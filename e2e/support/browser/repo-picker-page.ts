import type { Page } from "./playwright.ts";
import { textsOf } from "./read-text.ts";

/** The repository field of the New session dialog and its list, as a person uses them. */
export function repoPickerPage(page: Page) {
  const dialog = page.getByRole("dialog");
  const field = dialog.getByRole("combobox", { name: /^Repository/ });
  const list = dialog.getByRole("listbox", { name: "Repositories" });
  const rows = list.getByRole("option");
  return {
    opensTheRepositoryList: () => field.click(),
    typesToFilterRepositories: (text: string) => field.fill(text),
    pressesInTheRepositoryField: (key: string) => field.press(key),
    clicksTheRepositoryRow: (name: string) => rows.filter({ hasText: name }).first().click(),
    /** Each row of the list as text: the name, a "discovered" badge when there is one, then the path. */
    repositoryRows: (): Promise<string[]> => textsOf(rows),
    /** The one row that is highlighted for Enter. */
    highlightedRepositoryRow: (): Promise<string[]> =>
      textsOf(rows.and(page.locator("[aria-selected=true]"))),
    /** The parts of the rows that the typed words matched. */
    matchedText: (): Promise<string[]> => textsOf(dialog.locator("[role=listbox] mark")),
    /** What the field holds. */
    repositoryFieldText: (): Promise<string> => field.inputValue(),
    /** Everything the open list says, rows and notes alike. */
    repositoryListText: async (): Promise<string> => (await textsOf(list)).join("\n"),
    /** Whether the list is open. */
    repositoryListIsOpen: async (): Promise<boolean> =>
      (await field.getAttribute("aria-expanded")) === "true",
    /** The quiet line under the field: searching, done, or cut short. */
    repositoryHint: async (): Promise<string> =>
      (await textsOf(dialog.getByRole("status"))).join(" "),
  };
}
