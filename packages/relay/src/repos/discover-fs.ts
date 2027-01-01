import { readdir, stat } from "node:fs/promises";
import { join } from "node:path";
import type { DiscoverFs, Entry } from "./discover.ts";

function kindOf(entry: { isDirectory(): boolean; isFile(): boolean }): Entry["kind"] {
  if (entry.isDirectory()) return "dir";
  return entry.isFile() ? "file" : "other";
}

const mtimeOf = (path: string): Promise<number | undefined> =>
  stat(path).then(
    (info) => info.mtimeMs,
    () => undefined,
  );

/** Discovery on the real disk. A link is neither a folder nor a file here, so it is never followed. */
export const diskFs: DiscoverFs = {
  list: async (dir) => {
    const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
    return entries.map((entry) => ({ name: entry.name, kind: kindOf(entry) }));
  },
  modifiedAt: async (repo) =>
    (await mtimeOf(join(repo, ".git", "HEAD"))) ?? (await mtimeOf(repo)) ?? 0,
};
