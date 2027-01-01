import { basename, join } from "node:path";
import type { DiscoveredRepo } from "@agentcontrol/protocol";

/** One thing in a folder; only real folders and files count, a link is "other" and never followed. */
export type Entry = { name: string; kind: "dir" | "file" | "other" };

/** The only way discovery touches the disk: reading folders and file times, never writing. */
export interface DiscoverFs {
  /** The entries of a folder; none when it does not exist or cannot be read. */
  list(dir: string): Promise<Entry[]>;
  /** When the repository's `.git/HEAD` (else its folder) last changed, in milliseconds. */
  modifiedAt(repo: string): Promise<number>;
}

export type DiscoverCall = {
  fs: DiscoverFs;
  home: string;
  /** Paths the relay already has registered. */
  known: ReadonlySet<string>;
  now: () => number;
  /** How long to look before giving up; about 3 s. */
  budgetMs: number;
  /** The most repositories to report. */
  cap: number;
};

/** The usual places people keep code, below the home folder. */
const ROOTS = [
  "code",
  "Code",
  "dev",
  "Developer",
  "projects",
  "Projects",
  "src",
  "work",
  "workspace",
  "repos",
  "github",
  "GitHub",
  "Documents/GitHub",
  "Documents/code",
  "Desktop",
];
const DEEP = 4;
/** Also the folders macOS guards with a privacy prompt: the home-level pass must not open them. */
const SKIPPED = new Set([
  "Documents",
  "Downloads",
  "Pictures",
  "Movies",
  "Music",
  "Public",
  "Desktop",
  "node_modules",
  "Library",
  ".Trash",
  ".cache",
  ".npm",
  ".bun",
]);
/** Folders that hold build output: never searched, but a repository with such a name is found. */
const REPO_ONLY = new Set(["dist", "build", "target", "vendor"]);

type Work = { dir: string; depth: number; max: number; repoOnly?: boolean };

/**
 * The folders to start from: each usual place that is there (deep), and the home folder itself
 * (one level). A place counts only when the home folder lists it with that very spelling, so
 * `code` and `Code` are one folder on a disk that ignores case, not two.
 */
async function startsOf(fs: DiscoverFs, home: string): Promise<Work[]> {
  const names = new Set((await fs.list(home)).map((entry) => entry.name));
  const there = ROOTS.filter((root) => names.has(root.split("/")[0] ?? root));
  const places = there.map((name) => ({ dir: join(home, name), depth: 0, max: DEEP }));
  return [{ dir: home, depth: 0, max: 1 }, ...places];
}

const isRepoFolder = (entries: readonly Entry[]): boolean =>
  entries.some((entry) => entry.name === ".git" && entry.kind !== "other");

const isWorthEntering = (entry: Entry): boolean =>
  entry.kind === "dir" && !entry.name.startsWith(".") && !SKIPPED.has(entry.name);

/** Whether `work.dir` is a repository (a start folder is never one), else the folders to look in next. */
async function look(fs: DiscoverFs, work: Work): Promise<{ repo: boolean; next: Work[] }> {
  const entries = await fs.list(work.dir);
  if (work.depth > 0 && isRepoFolder(entries)) return { repo: true, next: [] };
  if (work.depth >= work.max || work.repoOnly) return { repo: false, next: [] };
  const deeper = entries.filter(isWorthEntering);
  return {
    repo: false,
    next: deeper.map((entry) => ({
      ...work,
      dir: join(work.dir, entry.name),
      depth: work.depth + 1,
      repoOnly: REPO_ONLY.has(entry.name),
    })),
  };
}

/** Walks the usual places breadth first until done, out of time, or out of room. */
async function walk(call: DiscoverCall): Promise<{ paths: Set<string>; truncated: boolean }> {
  const { fs, home, now, budgetMs, cap } = call;
  const deadline = now() + budgetMs;
  const queue = await startsOf(fs, home);
  const paths = new Set<string>();
  for (let work = queue.shift(); work !== undefined; work = queue.shift()) {
    if (paths.size >= cap || now() > deadline) return { paths, truncated: true };
    const found = await look(fs, work);
    if (found.repo) paths.add(work.dir);
    queue.push(...found.next);
  }
  return { paths, truncated: false };
}

/**
 * The git repositories in the usual places under the home folder, newest first. A folder that
 * holds `.git` (a folder, or a file for a worktree) is a repository and is not searched further.
 * Read-only: no git command is run and nothing is written.
 */
export async function discoverRepos(
  call: DiscoverCall,
): Promise<{ repos: DiscoveredRepo[]; truncated: boolean }> {
  const { paths, truncated } = await walk(call);
  const repos = await Promise.all(
    [...paths].map(async (path) => ({
      path,
      name: basename(path),
      modifiedAt: await call.fs.modifiedAt(path),
      known: call.known.has(path),
    })),
  );
  return { repos: repos.sort((a, b) => b.modifiedAt - a.modifiedAt), truncated };
}
