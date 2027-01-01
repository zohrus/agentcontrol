import type { DiscoveredRepo, RepoInfo } from "@agentcontrol/protocol";

/** A repository the picker offers: one the app already knows, or one found on the machine. */
export type RepoOption = { path: string; name: string; discovered: boolean };
/** The last row of the list: add the typed folder as a new repository. */
export type AddFolderRow = { addFolder: string };
export type Row = RepoOption | AddFolderRow;

export const isAddFolder = (row: Row): row is AddFolderRow => "addFolder" in row;

const nameOf = (path: string): string => path.split("/").filter(Boolean).pop() ?? path;

/**
 * Known repositories first, the one added last on top, then the ones found on the machine in the
 * order the search gave them. The order only depends on the two inputs, so it never shuffles
 * while the user types.
 */
export function optionsOf(
  known: readonly RepoInfo[],
  found: readonly DiscoveredRepo[],
): RepoOption[] {
  const usedPaths = new Set(known.map((repo) => repo.path));
  const used = [...known].reverse().map((repo) => ({
    path: repo.path,
    name: nameOf(repo.path),
    discovered: false,
  }));
  const fresh = found
    .filter((repo) => !usedPaths.has(repo.path))
    .map((repo) => ({ path: repo.path, name: repo.name, discovered: true }));
  return [...used, ...fresh];
}

/** The words of what the user typed, lower case; a match needs every one of them, in any order. */
export const termsOf = (query: string): string[] =>
  query.toLowerCase().split(/\s+/).filter(Boolean);

const matches = (option: RepoOption, terms: readonly string[]): boolean => {
  const text = `${option.name} ${option.path}`.toLowerCase();
  return terms.every((term) => text.includes(term));
};

/** Whether the text reads as a folder path rather than words to filter by. */
const looksLikePath = (text: string): boolean => /^\s*[/~]/.test(text);

/** The rows to show for what is typed: the matches, then "Add folder" for a typed path nobody has. */
export function rowsFor(options: readonly RepoOption[], query: string): Row[] {
  const terms = termsOf(query);
  const found: Row[] = options.filter((option) => matches(option, terms));
  const typed = query.trim();
  const isKnownPath = options.some((option) => option.path === typed);
  return looksLikePath(query) && !isKnownPath ? [...found, { addFolder: typed }] : found;
}

export type Segment = { text: string; hit: boolean };

function markAll(mask: boolean[], lower: string, term: string): void {
  for (let at = lower.indexOf(term); at !== -1; at = lower.indexOf(term, at + term.length)) {
    mask.fill(true, at, at + term.length);
  }
}

function group(text: string, mask: readonly boolean[]): Segment[] {
  const segments: Segment[] = [];
  for (let index = 0; index < text.length; index++) {
    const hit = mask[index] === true;
    const last = segments.at(-1);
    if (last?.hit === hit) last.text += text.charAt(index);
    else segments.push({ text: text.charAt(index), hit });
  }
  return segments;
}

/** `text` cut into pieces, each saying whether a typed word matched it (case-insensitive). */
export function segmentsOf(text: string, terms: readonly string[]): Segment[] {
  const lower = text.toLowerCase();
  const mask = new Array<boolean>(lower.length).fill(false);
  if (lower.length === text.length)
    terms.forEach((term) => {
      markAll(mask, lower, term);
    });
  return group(text, mask);
}
