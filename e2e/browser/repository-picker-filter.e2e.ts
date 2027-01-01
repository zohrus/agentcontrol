import { afterEach, test } from "bun:test";
import {
  expectMatchedTextToBe,
  expectRepositoryListToOffer,
  expectRepositoryRowBadge,
  expectRepositoryRowToShowFullPath,
} from "../support/browser/repo-picker-expectations.ts";
import {
  aListOfFourFoundRepositories,
  aListWithBillingService,
  aListWithAKnownRepoAndTwoFoundOnes,
  knownRepoName,
} from "../support/browser/repo-picker-setups.ts";
import {
  BROWSER_TEST_TIMEOUT_MS,
  startAppInBrowser,
} from "../support/browser/start-app-in-browser.ts";
import { cleanUpAfterTest } from "../support/setup/cleanup.ts";

afterEach(cleanUpAfterTest);

test(
  "typing in the repository field filters the list by name or path, with the words in any order",
  async () => {
    // ********************************************************************
    // ** GIVEN the New session dialog is open on a machine with four repositories in its home folder
    // ********************************************************************
    const app = await startAppInBrowser();
    await aListOfFourFoundRepositories(app);

    // ********************************************************************
    // ** WHEN the user types part of a name
    // ********************************************************************
    await app.page.typesToFilterRepositories("bill");

    // ********************************************************************
    // ** THEN only the matching repository is listed
    // ********************************************************************
    await expectRepositoryListToOffer(app, ["billing"]);
    // AND typing a folder that only appears in a path finds that repository
    await app.page.typesToFilterRepositories("WORK");
    await expectRepositoryListToOffer(app, ["api-ledger"]);
    // AND words match in any order
    await app.page.typesToFilterRepositories("ledger api");
    await expectRepositoryListToOffer(app, ["api-ledger"]);
  },
  BROWSER_TEST_TIMEOUT_MS,
);

test(
  "each repository is listed with its full path, known ones first, and found ones are marked discovered",
  async () => {
    // ********************************************************************
    // ** GIVEN a repository the app already uses and two more in the home folder
    // ********************************************************************
    const app = await startAppInBrowser();

    // ********************************************************************
    // ** WHEN the user opens the list
    // ********************************************************************
    await aListWithAKnownRepoAndTwoFoundOnes(app);

    // ********************************************************************
    // ** THEN every row shows the whole path
    // ********************************************************************
    const newer = { name: "newer", path: `${app.homeDir}/code/newer` };
    await expectRepositoryRowToShowFullPath(app, newer);
    await expectRepositoryRowToShowFullPath(app, { name: knownRepoName(app), path: app.repoPath });
    // AND only the found ones are marked discovered
    await expectRepositoryRowBadge(app, { name: "newer", discovered: true });
    await expectRepositoryRowBadge(app, { name: knownRepoName(app), discovered: false });
  },
  BROWSER_TEST_TIMEOUT_MS,
);

test(
  "the words that match are marked in the list",
  async () => {
    // ********************************************************************
    // ** GIVEN the New session dialog is open with a repository called billing-service
    // ********************************************************************
    const app = await startAppInBrowser();
    await aListWithBillingService(app);

    // ********************************************************************
    // ** WHEN the user types "BILL serv"
    // ********************************************************************
    await app.page.typesToFilterRepositories("BILL serv");

    // ********************************************************************
    // ** THEN those parts of the name and of the path are marked, and nothing else
    // ********************************************************************
    await expectMatchedTextToBe(app, ["bill", "serv"]);
  },
  BROWSER_TEST_TIMEOUT_MS,
);
