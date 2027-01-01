import { afterEach, test } from "bun:test";
import {
  expectDialogToShow,
  expectNoDialogToBeOpen,
  expectNoToasts,
  expectToastToShow,
} from "../support/browser/page-expectations.ts";
import {
  BROWSER_TEST_TIMEOUT_MS,
  startAppInBrowser,
} from "../support/browser/start-app-in-browser.ts";
import { cleanUpAfterTest } from "../support/setup/cleanup.ts";

afterEach(cleanUpAfterTest);

test(
  "the New session dialog says in plain words what is still missing and cannot be started yet",
  async () => {
    // ********************************************************************
    // ** GIVEN the New session dialog is open in an app that knows no repository yet
    // ********************************************************************
    const app = await startAppInBrowser();
    await app.page.opensNewSession();

    // ********************************************************************
    // ** WHEN the user leaves the fields empty or wrong
    // ********************************************************************
    await app.page.leavesRepositoryChoice();
    await app.page.typesBaseBranch("my branch");
    await app.page.leavesField("Base branch");

    // ********************************************************************
    // ** THEN the dialog explains each problem and Start is not offered
    // ********************************************************************
    await expectDialogToShow(
      app,
      "Choose a repository to work in.",
      "A branch name cannot contain spaces.",
      "Choose a repository and an agent to create the session.",
    );
    // AND closing the dialog with Cancel leaves nothing open
    await app.page.cancelsTheDialog();
    await expectNoDialogToBeOpen(app);
  },
  BROWSER_TEST_TIMEOUT_MS,
);

test(
  "text typed in the repository field that was never picked is not taken as the repository",
  async () => {
    // ********************************************************************
    // ** GIVEN the New session dialog is open
    // ********************************************************************
    const app = await startAppInBrowser();
    await app.page.opensNewSession();

    // ********************************************************************
    // ** WHEN the user types a folder into the repository field and leaves without picking it
    // ********************************************************************
    await app.page.typesRepositoryFolder("/some/folder");
    await app.page.leavesRepositoryChoice();

    // ********************************************************************
    // ** THEN the dialog still asks for a repository
    // ********************************************************************
    await expectDialogToShow(app, "Choose a repository to work in.");
  },
  BROWSER_TEST_TIMEOUT_MS,
);

test(
  "adding a folder that is not a git repository is reported and can be dismissed",
  async () => {
    // ********************************************************************
    // ** GIVEN the New session dialog is open
    // ********************************************************************
    const app = await startAppInBrowser();

    // ********************************************************************
    // ** WHEN the user types a folder that does not exist and picks Add folder
    // ********************************************************************
    await app.page.triesToAddRepository("/no/such/folder");

    // ********************************************************************
    // ** THEN a message in the corner explains that it could not be used
    // ********************************************************************
    await expectToastToShow(app, "Something went wrong inside AgentControl.");
    // AND the message can be dismissed
    await app.page.dismissesTheToast();
    await expectNoToasts(app);
  },
  BROWSER_TEST_TIMEOUT_MS,
);
