import { RelayName } from "@agentcontrol/protocol";
import { afterEach, test } from "bun:test";
import {
  expectDialogToShow,
  expectNoDialogToBeOpen,
} from "../support/browser/page-expectations.ts";
import {
  expectHighlightedRepository,
  expectRepositoryFieldToHold,
  expectRepositoryListToBe,
  expectSessionStartedInRepository,
} from "../support/browser/repo-picker-expectations.ts";
import {
  aFoundRepositoryNamedFreshProject,
  aListOfTwoApiRepositories,
  aRepositoryOutsideTheUsualPlaces,
} from "../support/browser/repo-picker-setups.ts";
import {
  BROWSER_TEST_TIMEOUT_MS,
  startAppInBrowser,
} from "../support/browser/start-app-in-browser.ts";
import { cleanUpAfterTest } from "../support/setup/cleanup.ts";
import { aRelayThatIsSlowToAnswer } from "../support/setup/slow-relay.ts";

afterEach(cleanUpAfterTest);

test(
  "arrow keys move through the list and Enter picks the highlighted repository",
  async () => {
    // ********************************************************************
    // ** GIVEN two repositories named api in the home folder, filtered by typing "api"
    // ********************************************************************
    const app = await startAppInBrowser();
    const gateway = await aListOfTwoApiRepositories(app);
    await app.page.typesToFilterRepositories("api");
    await expectHighlightedRepository(app, "api-ledger");

    // ********************************************************************
    // ** WHEN the user presses the down arrow and then Enter
    // ********************************************************************
    await app.page.pressesInTheRepositoryField("ArrowDown");
    await expectHighlightedRepository(app, "api-gateway");
    await app.page.pressesInTheRepositoryField("Enter");

    // ********************************************************************
    // ** THEN the field holds the second repository's path and the list is closed
    // ********************************************************************
    await expectRepositoryFieldToHold(app, gateway);
    await expectRepositoryListToBe(app, "closed");
  },
  BROWSER_TEST_TIMEOUT_MS,
);

test(
  "Escape closes the list first and the dialog the second time",
  async () => {
    // ********************************************************************
    // ** GIVEN the New session dialog is open with the repository list showing
    // ********************************************************************
    const app = await startAppInBrowser();
    await aListOfTwoApiRepositories(app);

    // ********************************************************************
    // ** WHEN the user presses Escape
    // ********************************************************************
    await app.page.pressesInTheRepositoryField("Escape");

    // ********************************************************************
    // ** THEN the list closes and the dialog stays
    // ********************************************************************
    await expectRepositoryListToBe(app, "closed");
    await expectDialogToShow(app, "New session");
    // AND Escape again closes the dialog
    await app.page.pressesInTheRepositoryField("Escape");
    await expectNoDialogToBeOpen(app);
  },
  BROWSER_TEST_TIMEOUT_MS,
);

test(
  "picking a repository that was only discovered starts a session in it",
  async () => {
    // ********************************************************************
    // ** GIVEN a git repository in the home folder that the app has never used
    // ********************************************************************
    const app = await startAppInBrowser();
    const repo = await aFoundRepositoryNamedFreshProject(app);

    // ********************************************************************
    // ** WHEN the user clicks it in the list and creates the session
    // ********************************************************************
    await app.page.clicksTheRepositoryRow("fresh-project");
    await expectRepositoryFieldToHold(app, repo);
    await app.page.choosesAgent("Mock agent");
    await app.page.createsTheSession();

    // ********************************************************************
    // ** THEN the session runs in that repository
    // ********************************************************************
    await expectSessionStartedInRepository(app, repo);
  },
  BROWSER_TEST_TIMEOUT_MS,
);

test(
  "a typed path that matches nothing offers to add that folder",
  async () => {
    // ********************************************************************
    // ** GIVEN a git repository outside every usual place
    // ********************************************************************
    const app = await startAppInBrowser();
    const repo = await aRepositoryOutsideTheUsualPlaces(app);

    // ********************************************************************
    // ** WHEN the user types its absolute path
    // ********************************************************************
    await app.page.typesToFilterRepositories(repo);

    // ********************************************************************
    // ** THEN the last row says "Add folder" with that path, and picking it selects the repository
    // ********************************************************************
    await expectDialogToShow(app, "Add folder", repo);
    await app.page.addsTheRepository();
    await expectRepositoryFieldToHold(app, repo);
  },
  BROWSER_TEST_TIMEOUT_MS,
);

test(
  "a second pick while the first repository is still being added is ignored",
  async () => {
    // ********************************************************************
    // ** GIVEN two found repositories and a relay slow to register repositories
    // ********************************************************************
    const relay = aRelayThatIsSlowToAnswer(RelayName.reposAdd);
    const app = await startAppInBrowser({ relayWire: relay.wire });
    const gateway = await aListOfTwoApiRepositories(app);

    // ********************************************************************
    // ** WHEN the user clicks api-gateway and, before it is added, api-ledger
    // ********************************************************************
    await app.page.clicksTheRepositoryRow("api-gateway");
    await app.page.clicksTheRepositoryRow("api-ledger");
    relay.answers();

    // ********************************************************************
    // ** THEN the field holds api-gateway, the first choice
    // ********************************************************************
    await expectRepositoryFieldToHold(app, gateway);
  },
  BROWSER_TEST_TIMEOUT_MS,
);
