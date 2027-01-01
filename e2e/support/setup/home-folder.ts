import { mkdir, mkdtemp, realpath, rm, symlink, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { onTestEnd } from "./cleanup.ts";
import { git } from "./git.ts";

/** A fresh, empty home folder for the relay to look in, removed when the test ends. */
export async function aHomeFolder(): Promise<string> {
  const home = await realpath(await mkdtemp(join(tmpdir(), "agentcontrol-home-")));
  onTestEnd(() => rm(home, { recursive: true, force: true }));
  return home;
}

/** Says when the repository last changed (its `.git/HEAD`), which is what orders the list. */
async function changedAt(head: string, when: Date | undefined): Promise<void> {
  if (when !== undefined) await utimes(head, when, when);
}

/** A folder that looks like a git repository to discovery (`.git/HEAD`), without running git. */
export async function homeHasAFolderThatLooksLikeARepo(
  home: string,
  path: string,
  options: { changedAt?: Date } = {},
): Promise<void> {
  const head = join(home, path, ".git", "HEAD");
  await mkdir(join(home, path, ".git"), { recursive: true });
  await writeFile(head, "ref: refs/heads/main\n");
  await changedAt(head, options.changedAt);
}

/** A linked worktree: `.git` is a file that points at the main repository. */
export async function homeHasALinkedWorktree(home: string, path: string): Promise<void> {
  await mkdir(join(home, path), { recursive: true });
  await writeFile(join(home, path, ".git"), "gitdir: /elsewhere/.git/worktrees/x\n");
}

/** A folder that is not a repository. */
export async function homeHasAPlainFolder(home: string, path: string): Promise<void> {
  await mkdir(join(home, path), { recursive: true });
}

/** A link at `path` that leads to `target`. */
export async function homeHasALink(home: string, call: { path: string; target: string }) {
  await mkdir(dirname(join(home, call.path)), { recursive: true });
  await symlink(call.target, join(home, call.path), "dir");
}

/** A real git repository with one commit, which a session can be started in. */
export async function homeHasARealRepo(
  home: string,
  path: string,
  options: { changedAt?: Date } = {},
): Promise<string> {
  const repo = join(home, path);
  await mkdir(repo, { recursive: true });
  await git(repo, "init", "--initial-branch=main");
  await git(repo, "config", "user.name", "Test User");
  await git(repo, "config", "user.email", "test@example.com");
  await writeFile(join(repo, "README.md"), "# Demo\n");
  await git(repo, "add", "README.md");
  await git(repo, "commit", "-m", "Initial commit");
  await changedAt(join(repo, ".git", "HEAD"), options.changedAt);
  return repo;
}

/** `count` folders that look like repositories, under `repos/` in the home folder. */
export async function homeHasManyRepos(home: string, count: number): Promise<void> {
  const numbers = Array.from({ length: count }, (_, index) => String(index));
  await Promise.all(numbers.map((n) => homeHasAFolderThatLooksLikeARepo(home, `repos/r${n}`)));
}
