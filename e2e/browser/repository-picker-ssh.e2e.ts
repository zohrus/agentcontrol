import { afterEach, test } from "bun:test";
import {
  expectRepositoryListToOffer,
  expectRepositoryRowToShowFullPath,
} from "../support/browser/repo-picker-expectations.ts";
import { startSshAppInBrowser } from "../support/browser/start-ssh-app-in-browser.ts";
import { cleanUpAfterTest } from "../support/setup/cleanup.ts";
import { homeHasAFolderThatLooksLikeARepo } from "../support/setup/home-folder.ts";

// Every ssh call is a real handshake and the suite runs files side by side.
const SSH_BROWSER_TEST_TIMEOUT_MS = 90_000;

afterEach(cleanUpAfterTest);

test(
  "choosing an ssh workspace lists the repositories found on that machine, with their paths there",
  async () => {
    // ********************************************************************
    // ** GIVEN a connected ssh workspace with a repository in its home folder, and one on this Mac
    // ********************************************************************
    const app = await startSshAppInBrowser();
    await app.ssh.addsTheHost();
    await homeHasAFolderThatLooksLikeARepo(app.host.home, "code/remote-project");
    await homeHasAFolderThatLooksLikeARepo(app.homeDir, "code/local-project");
    await app.page.opensNewSession();
    await app.page.opensTheRepositoryList();
    await expectRepositoryListToOffer(app, ["local-project"]);

    // ********************************************************************
    // ** WHEN the user switches the dialog to the ssh workspace
    // ********************************************************************
    await app.page.choosesWorkspace(app.host.alias);

    // ********************************************************************
    // ** THEN the list shows the host's repository with its path on the host, and not this Mac's
    // ********************************************************************
    await app.page.opensTheRepositoryList();
    await expectRepositoryListToOffer(app, ["remote-project"]);
    await expectRepositoryRowToShowFullPath(app, {
      name: "remote-project",
      path: `${app.host.home}/code/remote-project`,
    });
  },
  SSH_BROWSER_TEST_TIMEOUT_MS,
);
