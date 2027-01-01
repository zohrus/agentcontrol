import { RelayName } from "@agentcontrol/protocol";
import { afterEach, test } from "bun:test";
import { expectDialogToShow } from "../support/browser/page-expectations.ts";
import {
  expectRepositoryHintToSay,
  expectRepositoryListToOffer,
  expectRepositoryListToSay,
} from "../support/browser/repo-picker-expectations.ts";
import { knownRepoName } from "../support/browser/repo-picker-setups.ts";
import {
  BROWSER_TEST_TIMEOUT_MS,
  startAppInBrowser,
} from "../support/browser/start-app-in-browser.ts";
import { cleanUpAfterTest } from "../support/setup/cleanup.ts";
import {
  homeHasAFolderThatLooksLikeARepo,
  homeHasManyRepos,
} from "../support/setup/home-folder.ts";
import { aRelayThatIsSlowToAnswer } from "../support/setup/slow-relay.ts";

afterEach(cleanUpAfterTest);

test(
  "words that match no repository say so",
  async () => {
    // ********************************************************************
    // ** GIVEN the New session dialog is open with one repository in the home folder
    // ********************************************************************
    const app = await startAppInBrowser();
    await homeHasAFolderThatLooksLikeARepo(app.homeDir, "code/billing");
    await app.page.opensNewSession();

    // ********************************************************************
    // ** WHEN the user types words that appear in no name or path
    // ********************************************************************
    await app.page.typesToFilterRepositories("zzzz");

    // ********************************************************************
    // ** THEN the list says nothing matches
    // ********************************************************************
    await expectDialogToShow(app, "No repositories match “zzzz”.");
  },
  BROWSER_TEST_TIMEOUT_MS,
);

test(
  "a machine with no repositories at all says how to add one",
  async () => {
    // ********************************************************************
    // ** GIVEN a home folder with no repository and an app that knows none
    // ********************************************************************
    const app = await startAppInBrowser();

    // ********************************************************************
    // ** WHEN the user opens the list once the search is done
    // ********************************************************************
    await app.page.opensNewSession();
    await expectRepositoryHintToSay(app, "Type to filter");
    await app.page.opensTheRepositoryList();

    // ********************************************************************
    // ** THEN it says none were found and to type a folder
    // ********************************************************************
    await expectDialogToShow(app, "No repositories found yet. Type a folder path to add one.");
  },
  BROWSER_TEST_TIMEOUT_MS,
);

test(
  "when the search was cut short the dialog says only the first repositories are shown",
  async () => {
    // ********************************************************************
    // ** GIVEN a home folder with more than 500 repositories
    // ********************************************************************
    const app = await startAppInBrowser();
    await homeHasManyRepos(app.homeDir, 501);

    // ********************************************************************
    // ** WHEN the user opens the New session dialog
    // ********************************************************************
    await app.page.opensNewSession();

    // ********************************************************************
    // ** THEN the line under the field says the list is not complete
    // ********************************************************************
    await expectRepositoryHintToSay(app, "Showing the first repositories found");
  },
  BROWSER_TEST_TIMEOUT_MS,
);

test(
  "while the search runs the known repositories are offered and the found ones are added below them",
  async () => {
    // ********************************************************************
    // ** GIVEN a repository the app knows, one more in the home folder, and a relay slow to search
    // ********************************************************************
    const relay = aRelayThatIsSlowToAnswer(RelayName.reposDiscover);
    const app = await startAppInBrowser({ relayWire: relay.wire });
    await app.user.addsTheRepo();
    await homeHasAFolderThatLooksLikeARepo(app.homeDir, "code/found-later");

    // ********************************************************************
    // ** WHEN the user opens the dialog and the list before the search has finished
    // ********************************************************************
    await app.page.opensNewSession();
    await app.page.opensTheRepositoryList();

    // ********************************************************************
    // ** THEN the line under the field says it is looking, and only the known repository is listed
    // ********************************************************************
    await expectRepositoryHintToSay(app, "Looking for repositories…");
    await expectRepositoryListToOffer(app, [knownRepoName(app)]);
    // AND when the search ends the found repository is added below it
    relay.answers();
    await expectRepositoryListToOffer(app, [knownRepoName(app), "found-later"]);
  },
  BROWSER_TEST_TIMEOUT_MS,
);

test(
  "with nothing known yet, the list itself says it is still looking while the search runs",
  async () => {
    // ********************************************************************
    // ** GIVEN an app that knows no repository and a relay slow to search
    // ********************************************************************
    const relay = aRelayThatIsSlowToAnswer(RelayName.reposDiscover);
    const app = await startAppInBrowser({ relayWire: relay.wire });
    await app.page.opensNewSession();

    // ********************************************************************
    // ** WHEN the user opens the list before the search has finished
    // ********************************************************************
    await app.page.opensTheRepositoryList();

    // ********************************************************************
    // ** THEN the list says it is looking instead of claiming nothing matches
    // ********************************************************************
    await expectRepositoryListToSay(app, "Looking for repositories…");
    relay.answers();
  },
  BROWSER_TEST_TIMEOUT_MS,
);
