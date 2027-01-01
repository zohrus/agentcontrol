import { addRepositoryPage } from "./add-repository-page.ts";
import { messageBoxPage } from "./message-box-page.ts";
import type { Page } from "./playwright.ts";
import { textOf } from "./read-text.ts";
import { repoPickerPage } from "./repo-picker-page.ts";

const dialogOf = (page: Page) => page.getByRole("dialog");

/** What to start a session with, typed into the New session dialog. */
export type NewSession = { repoPath: string; agent: string; prompt: string; baseBranch?: string };

const repositoryField = (page: Page) =>
  dialogOf(page).getByRole("combobox", { name: /^Repository/ });

/**
 * Types the folder into the repository field. The list is opened first: a repository the app
 * knows already fills the field, and typing the same text again would change nothing.
 */
async function typesRepositoryFolder(page: Page, folder: string): Promise<void> {
  await repositoryField(page).click();
  await repositoryField(page).fill(folder);
}

/**
 * Picks the row whose path is the folder typed in the field (the "Add folder" row, or the
 * repository's own row when the app knows it already) and waits until the list closes with it selected.
 */
async function addsTheRepository(page: Page): Promise<void> {
  const typed = await repositoryField(page).inputValue();
  const row = dialogOf(page)
    .getByRole("option")
    .filter({ has: page.getByText(typed, { exact: true }) });
  await row.first().click();
  await dialogOf(page)
    .getByRole("combobox", { name: /^Repository/, expanded: false })
    .waitFor();
}

/** Opens "Advanced" in the New session dialog, unless it is open already. */
async function opensAdvanced(page: Page): Promise<void> {
  const dialog = dialogOf(page);
  if ((await dialog.locator("details").getAttribute("open")) !== null) return;
  await dialog.getByText("Advanced", { exact: true }).click();
}

/** Opens "Advanced" and types the base branch. */
async function typesBranch(page: Page, branch: string): Promise<void> {
  await opensAdvanced(page);
  await dialogOf(page).getByLabel("Base branch").fill(branch);
}

/** The New session dialog, field by field. */
function newSessionForm(page: Page) {
  const dialog = dialogOf(page);
  return {
    opensNewSession: () => page.getByRole("button", { name: "New session", exact: true }).click(),
    choosesWorkspace: (label: string) =>
      dialog.getByRole("combobox", { name: /^Workspace/ }).selectOption({ label }),
    typesRepositoryFolder: (folder: string) => typesRepositoryFolder(page, folder),
    addsTheRepository: () => addsTheRepository(page),
    choosesAgent: (agent: string) =>
      dialog.getByRole("combobox", { name: /^Agent/ }).selectOption({ label: agent }),
    typesBaseBranch: (branch: string) => typesBranch(page, branch),
    createsTheSession: () =>
      dialog.getByRole("button", { name: "Create session", exact: true }).click(),
    cancelsTheDialog: () => dialog.getByRole("button", { name: "Cancel", exact: true }).click(),
    /** Visits a field and leaves it again, so the dialog checks it and may complain. */
    leavesField: async (label: string): Promise<void> => {
      const field = dialog.getByLabel(label);
      await field.focus();
      await field.blur();
    },
    leavesRepositoryChoice: async (): Promise<void> => {
      const choice = dialog.getByRole("combobox", { name: /^Repository/ });
      await choice.focus();
      await choice.blur();
    },
  };
}

/** Writes the first prompt in the open session's message box and sends it. */
async function sendsFirstPrompt(page: Page, prompt: string): Promise<void> {
  const box = messageBoxPage(page);
  await box.writesInTheMessageBox(prompt);
  await box.pressesSend();
}

/** Opens New session, adds the repository, picks the agent and creates the session. */
async function createsSession(page: Page, session: Omit<NewSession, "prompt">): Promise<void> {
  const form = newSessionForm(page);
  await form.opensNewSession();
  await form.typesRepositoryFolder(session.repoPath);
  await form.addsTheRepository();
  await form.choosesAgent(session.agent);
  if (session.baseBranch !== undefined) await form.typesBaseBranch(session.baseBranch);
  await form.createsTheSession();
}

/** The dialogs: New session, and the archive warning. */
export function dialogsPage(page: Page) {
  return {
    ...addRepositoryPage(page),
    ...repoPickerPage(page),
    ...newSessionForm(page),
    ...messageBoxPage(page),
    opensTheAdvancedOptions: () => opensAdvanced(page),
    sendsTheFirstPrompt: (prompt: string) => sendsFirstPrompt(page, prompt),
    createsSession: (session: Omit<NewSession, "prompt">) => createsSession(page, session),
    /** Creates the session in the dialog, then writes its first prompt in the session. */
    startsSession: async (session: NewSession): Promise<void> => {
      await createsSession(page, session);
      await sendsFirstPrompt(page, session.prompt);
    },
    archivesAnyway: () => dialogOf(page).getByRole("button", { name: "Archive anyway" }).click(),
    /** The text of the open dialog, or "" when none is open. */
    dialogText: (): Promise<string> => textOf(dialogOf(page)),
  };
}
