import type { ReposDiscoverResult } from "@agentcontrol/protocol";
import { join } from "node:path";

const pathsOf = (found: ReposDiscoverResult): string[] =>
  found.repos.map((repo) => repo.path).sort();

/** Discovery found exactly these repositories (paths relative to the home folder), and was complete. */
export function expectExactlyTheseRepositoriesFound(
  found: ReposDiscoverResult,
  expected: { home: string; repos: string[] },
): void {
  const wanted = expected.repos.map((repo) => join(expected.home, repo)).sort();
  const seen = pathsOf(found).map((path) => path.replace(expected.home, "~"));
  if (JSON.stringify(pathsOf(found)) === JSON.stringify(wanted) && !found.truncated) return;
  throw new Error(
    `expected discovery to find ${wanted.join(", ")} and finish, but it found ${seen.join(", ")}${found.truncated ? " and was cut short" : ""}`,
  );
}

/** Each repository found is named after its folder. */
export function expectRepositoriesNamedAfterTheirFolders(found: ReposDiscoverResult): void {
  const wrong = found.repos.find((repo) => !repo.path.endsWith(`/${repo.name}`));
  if (wrong === undefined) return;
  throw new Error(
    `expected "${wrong.path}" to be named after its folder, but it is "${wrong.name}"`,
  );
}

/** Discovery stopped at `count` repositories and says it was cut short. */
export function expectDiscoveryCutShortAt(found: ReposDiscoverResult, count: number): void {
  if (found.truncated && found.repos.length === count) return;
  const state = found.truncated ? "cut short" : "complete";
  throw new Error(
    `expected discovery to be cut short at ${String(count)} repositories, but it is ${state} with ${String(found.repos.length)}`,
  );
}

/** Only `path` is marked as already known. */
export function expectOnlyThisRepositoryKnown(found: ReposDiscoverResult, path: string): void {
  const known = found.repos.filter((repo) => repo.known).map((repo) => repo.path);
  if (known.length === 1 && known[0] === path) return;
  throw new Error(
    `expected only ${path} to be known, but known are: ${known.join(", ") || "none"}`,
  );
}

/** The repositories come newest first. */
export function expectNewestRepositoryFirst(found: ReposDiscoverResult): void {
  const times = found.repos.map((repo) => repo.modifiedAt);
  if (times.every((time, index) => index === 0 || (times[index - 1] ?? 0) >= time)) return;
  throw new Error(`expected repositories newest first, but their times are ${times.join(", ")}`);
}

/** The repository was registered under this path. */
export function expectRepositoryRegisteredAt(added: { path: string }, path: string): void {
  if (added.path === path) return;
  throw new Error(`expected the repository at ${path}, but it is registered at ${added.path}`);
}
