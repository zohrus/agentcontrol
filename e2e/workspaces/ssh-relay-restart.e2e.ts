import { afterEach, setDefaultTimeout, test } from "bun:test";
import { expectWorkspaceToBe } from "../support/expect/ssh-expectations.ts";
import {
  expectAgentToStartAndAnswer,
  expectHostRelayToRunFromTheAppsFolder,
  expectOldRelayToBeGone,
} from "../support/expect/ssh-relay-replaced-expectations.ts";
import { cleanUpAfterTest } from "../support/setup/cleanup.ts";
import { compileCurrentAndEarlierRelay } from "../support/setup/compiled-relay.ts";
import { startAppWithHostRunningABusyOlderRelay } from "../support/setup/ssh-busy-older-relay.ts";
import { programFileIsRemoved } from "../support/setup/ssh-compiled-relay.ts";
import { theAppsRelayFolderIsRemovedFromHost } from "../support/setup/ssh-relay-folders.ts";

// Every ssh call is a real handshake, and the suite runs files side by side.
setDefaultTimeout(90_000);
afterEach(cleanUpAfterTest);

const { compiled, binaries } = compileCurrentAndEarlierRelay();

test.skipIf(!compiled)(
  "Restart relay ends a busy relay of the older layout whose file was removed, and starts the app's own",
  async () => {
    // ********************************************************************
    // ** GIVEN a host whose busy relay runs from the older layout, with its file removed
    // ********************************************************************
    const { host, user, old } = await startAppWithHostRunningABusyOlderRelay(binaries);
    const workspace = await user.addsTheHost();
    expectWorkspaceToBe(workspace, "needs-relay-update");
    await programFileIsRemoved(old);
    // AND the folder the app installed its relay into is gone too
    await theAppsRelayFolderIsRemovedFromHost(host);

    // ********************************************************************
    // ** WHEN the user uses Restart relay
    // ********************************************************************
    await user.restartsTheRelayOn(workspace);

    // ********************************************************************
    // ** THEN the old relay is gone and the app's own relay runs from its folder
    // ********************************************************************
    await expectOldRelayToBeGone(old);
    await expectHostRelayToRunFromTheAppsFolder(host);
    // AND Claude Code starts and answers
    expectAgentToStartAndAnswer(await user.checksTheWorkspace(workspace), "claude-code");
  },
);
