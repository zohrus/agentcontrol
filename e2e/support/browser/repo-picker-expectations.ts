import { pageEventually, quote } from "./browser-expectations.ts";
import type { AppInBrowser } from "./start-app-in-browser.ts";

const firstLineOf = (row: string): string => row.split("\n")[0] ?? "";

/** The list offers exactly these repositories by name, in this order (the "Add folder" row is not one). */
export function expectRepositoryListToOffer(app: AppInBrowser, names: string[]): Promise<void> {
  return pageEventually(`expected the list to offer ${names.join(", ")}`, async () => {
    const rows = await app.page.repositoryRows();
    const shown = rows.map(firstLineOf).filter((name) => name !== "Add folder");
    return JSON.stringify(shown) === JSON.stringify(names)
      ? undefined
      : `it offers ${shown.join(", ") || "nothing"}`;
  });
}

async function rowNamed(app: AppInBrowser, name: string): Promise<string | undefined> {
  const rows = await app.page.repositoryRows();
  return rows.find((text) => firstLineOf(text) === name);
}

/** A row of the list shows the repository's name and, under it, its whole path. */
export function expectRepositoryRowToShowFullPath(
  app: AppInBrowser,
  expected: { name: string; path: string },
): Promise<void> {
  return pageEventually(
    `expected a row for ${expected.name} showing ${expected.path}`,
    async () => {
      const row = await rowNamed(app, expected.name);
      if (row === undefined) return `there is no row named ${expected.name}`;
      return row.includes(expected.path) ? undefined : `the row reads ${quote(row)}`;
    },
  );
}

/** A row carries the small "discovered" badge, or does not. */
export function expectRepositoryRowBadge(
  app: AppInBrowser,
  expected: { name: string; discovered: boolean },
): Promise<void> {
  return pageEventually(
    `expected ${expected.name} discovered: ${String(expected.discovered)}`,
    async () => {
      const row = await rowNamed(app, expected.name);
      if (row === undefined) return `there is no row named ${expected.name}`;
      const marked = row.includes("discovered");
      return marked === expected.discovered ? undefined : `the row reads ${quote(row)}`;
    },
  );
}

/** Every piece of text the typed words matched in the list is one of `words` (and there is some). */
export function expectMatchedTextToBe(app: AppInBrowser, words: string[]): Promise<void> {
  return pageEventually(`expected the matched text to be ${words.join(", ")}`, async () => {
    const matched = await app.page.matchedText();
    const wrong = matched.filter((text) => !words.includes(text.toLowerCase()));
    if (matched.length === 0) return "nothing is marked";
    return wrong.length === 0 ? undefined : `${wrong.join(", ")} is marked too`;
  });
}

/** The highlighted row (the one Enter picks) is the repository with this name. */
export function expectHighlightedRepository(app: AppInBrowser, name: string): Promise<void> {
  return pageEventually(`expected ${name} to be the highlighted row`, async () => {
    const rows = await app.page.highlightedRepositoryRow();
    const shown = rows.map(firstLineOf).join(", ");
    return shown === name ? undefined : `the highlighted row is ${shown || "none"}`;
  });
}

/** The repository field holds this text. */
export function expectRepositoryFieldToHold(app: AppInBrowser, text: string): Promise<void> {
  return pageEventually(`expected the repository field to hold ${text}`, async () => {
    const held = await app.page.repositoryFieldText();
    return held === text ? undefined : `it holds ${quote(held)}`;
  });
}

/** The list is open or closed. */
export function expectRepositoryListToBe(
  app: AppInBrowser,
  state: "open" | "closed",
): Promise<void> {
  return pageEventually(`expected the repository list to be ${state}`, async () => {
    const open = await app.page.repositoryListIsOpen();
    return open === (state === "open") ? undefined : `it is ${open ? "open" : "closed"}`;
  });
}

/** The quiet line under the field says this. */
export function expectRepositoryHintToSay(app: AppInBrowser, text: string): Promise<void> {
  return pageEventually(`expected the line under the field to say ${quote(text)}`, async () => {
    const hint = await app.page.repositoryHint();
    return hint.includes(text) ? undefined : `it says ${quote(hint)}`;
  });
}

/** A session in this repository was started. */
export function expectSessionStartedInRepository(app: AppInBrowser, path: string): Promise<void> {
  return pageEventually(`expected a session in ${path}`, async () => {
    const sessions = await app.sdk.sessions.list();
    const paths = sessions.map((session) => session.repoPath);
    return paths.includes(path)
      ? undefined
      : `the sessions are in ${paths.join(", ") || "no repository"}`;
  });
}

/** The open list itself (not the line under the field) says this. */
export function expectRepositoryListToSay(app: AppInBrowser, text: string): Promise<void> {
  return pageEventually(`expected the list to say ${quote(text)}`, async () => {
    const said = await app.page.repositoryListText();
    return said.includes(text) ? undefined : `it says ${quote(said)}`;
  });
}
