import { homeHasAFolderThatLooksLikeARepo, homeHasARealRepo } from "../setup/home-folder.ts";
import { expectRepositoryListToOffer } from "./repo-picker-expectations.ts";
import type { AppInBrowser } from "./start-app-in-browser.ts";

const DAY_MS = 86_400_000;
const daysAgo = (days: number): Date => new Date(Date.now() - days * DAY_MS);

/** The folder name of the repository the app was started with. */
export const knownRepoName = (app: AppInBrowser): string => app.repoPath.split("/").pop() ?? "";

/** The New session dialog, open with its list showing, once the search has filled it. */
async function opensTheListOfRepositories(app: AppInBrowser, names: string[]): Promise<void> {
  await app.page.opensNewSession();
  await app.page.opensTheRepositoryList();
  await expectRepositoryListToOffer(app, names);
}

/** Four repositories in the home folder, newest first: api-gateway, billing, ledger-tools, api-ledger. */
export async function aListOfFourFoundRepositories(app: AppInBrowser): Promise<void> {
  const { homeDir: home } = app;
  await homeHasAFolderThatLooksLikeARepo(home, "code/api-gateway", { changedAt: daysAgo(1) });
  await homeHasAFolderThatLooksLikeARepo(home, "code/billing", { changedAt: daysAgo(2) });
  await homeHasAFolderThatLooksLikeARepo(home, "dev/ledger-tools", { changedAt: daysAgo(3) });
  await homeHasAFolderThatLooksLikeARepo(home, "work/api-ledger", { changedAt: daysAgo(4) });
  await opensTheListOfRepositories(app, ["api-gateway", "billing", "ledger-tools", "api-ledger"]);
}

/** The repository the app already uses plus `newer` and `older` in the home folder. */
export async function aListWithAKnownRepoAndTwoFoundOnes(app: AppInBrowser): Promise<void> {
  await app.user.addsTheRepo();
  await homeHasAFolderThatLooksLikeARepo(app.homeDir, "code/older", { changedAt: daysAgo(5) });
  await homeHasAFolderThatLooksLikeARepo(app.homeDir, "code/newer", { changedAt: daysAgo(1) });
  await opensTheListOfRepositories(app, [knownRepoName(app), "newer", "older"]);
}

/** One repository, billing-service, in the home folder, with the list open. */
export async function aListWithBillingService(app: AppInBrowser): Promise<void> {
  await homeHasAFolderThatLooksLikeARepo(app.homeDir, "code/billing-service");
  await opensTheListOfRepositories(app, ["billing-service"]);
}

/** Two real repositories, api-ledger newer than api-gateway; returns the path of api-gateway. */
export async function aListOfTwoApiRepositories(app: AppInBrowser): Promise<string> {
  await homeHasARealRepo(app.homeDir, "code/api-ledger", { changedAt: daysAgo(1) });
  const gateway = await homeHasARealRepo(app.homeDir, "code/api-gateway", {
    changedAt: daysAgo(2),
  });
  await opensTheListOfRepositories(app, ["api-ledger", "api-gateway"]);
  return gateway;
}

/** A real repository the app never used, in the home folder; returns its path. */
export async function aFoundRepositoryNamedFreshProject(app: AppInBrowser): Promise<string> {
  const repo = await homeHasARealRepo(app.homeDir, "code/fresh-project");
  await app.mockAgent.writeScript();
  await opensTheListOfRepositories(app, ["fresh-project"]);
  return repo;
}

/** A real repository outside every usual place, with the dialog open; returns its path. */
export async function aRepositoryOutsideTheUsualPlaces(app: AppInBrowser): Promise<string> {
  const repo = await homeHasARealRepo(app.homeDir, "somewhere/else/deep/below/project");
  await app.page.opensNewSession();
  return repo;
}
