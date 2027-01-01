import type { Page } from "./playwright.ts";
import { firstTextOf } from "./read-text.ts";

/** Opens New session, types the folder and picks "Add folder". */
async function typesRepositoryFolder(page: Page, folder: string): Promise<void> {
  await page.getByRole("button", { name: "New session", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("combobox", { name: /^Repository/ }).fill(folder);
  await dialog.getByRole("option", { name: /^Add folder/ }).click();
}

/** Adding a repository by its folder, and what the dialog and the notices say about it. */
export function addRepositoryPage(page: Page) {
  return {
    /** Tries to add a repository by its folder, without starting a session. */
    triesToAddRepository: (folder: string): Promise<void> => typesRepositoryFolder(page, folder),
    /** The text of the repository field of the open dialog. */
    repositoryFolderField: (): Promise<string> =>
      page
        .getByRole("dialog")
        .getByRole("combobox", { name: /^Repository/ })
        .inputValue(),
    /** The text of the notification that reports a failure, or "" when there is none. */
    failureNoticeText: async (): Promise<string> => {
      // By attribute, because an open dialog hides everything behind it from role queries.
      const notice = page.locator('[role="alert"]');
      return firstTextOf(notice);
    },
  };
}
