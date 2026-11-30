import { afterEach, setDefaultTimeout, test } from "bun:test";
import { VERSION } from "@agentcontrol/protocol";
import {
  expectAgentToStartAndAnswer,
  expectClaudeCodeCheckNotToBlameTheDownload,
  expectClaudeCodeCheckToFailSaying,
  expectFolderToBeOnHost,
  expectFolderToBeRemovedFromHost,
  expectProgramToBeOnHost,
} from "../support/expect/ssh-relay-replaced-expectations.ts";
import {
  expectWorkspaceListedAs,
  expectWorkspaceToBe,
} from "../support/expect/ssh-expectations.ts";
import {
  expectHostRelayToBeUntouched,
  expectHostRelayToHaveBeenReplaced,
} from "../support/expect/ssh-host-expectations.ts";
import { cleanUpAfterTest } from "../support/setup/cleanup.ts";
import { compileRelayForThisMachine } from "../support/setup/compiled-relay.ts";
import {
  adaptersAreInstalledOn,
  programFileIsRemoved,
  startCompiledRelayOnHost,
} from "../support/setup/ssh-compiled-relay.ts";
import { startOldRelayOnHost } from "../support/setup/ssh-old-relay.ts";
import { anUnusedOlderReleaseIsOnTheHost } from "../support/setup/ssh-relay-folders.ts";
import { startAppWithSshHost } from "../support/setup/start-app-with-ssh-host.ts";

// Every ssh call is a real handshake, and the suite runs files side by side.
setDefaultTimeout(90_000);
afterEach(cleanUpAfterTest);

/** The relay this app is built with, and one built before an update of the same version. */
const current = compileRelayForThisMachine();
const earlier = compileRelayForThisMachine({ builtFrom: "built-before-the-update" });
const compiled = current !== undefined && earlier !== undefined;
const binaries = { current: current ?? "", earlier: earlier ?? "" };

test.skipIf(!compiled)(
  "a relay left running while a newer build of the same version is installed can still start an agent",
  async () => {
    // ********************************************************************
    // ** GIVEN a host whose relay of an earlier build is working on a session, with its adapters downloaded
    // ********************************************************************
    const { host, user } = await startAppWithSshHost({ relayBinary: binaries.current });
    await adaptersAreInstalledOn(host);
    const old = await startCompiledRelayOnHost(host, binaries.earlier);
    await old.startsWorkingSession();

    // ********************************************************************
    // ** WHEN the user adds the host, so the app installs its newer relay and leaves the busy one running
    // ********************************************************************
    const workspace = await user.addsTheHost();

    // ********************************************************************
    // ** THEN the workspace says it needs a relay update
    // ********************************************************************
    expectWorkspaceToBe(workspace, "needs-relay-update");
    // AND the relay that was left running can still start Claude Code
    expectAgentToStartAndAnswer(await old.checksTheAgents(), "claude-code");
  },
);

test.skipIf(!compiled)(
  "Check and repair of a relay whose file was removed says it must be restarted, not that a download failed",
  async () => {
    // ********************************************************************
    // ** GIVEN a connected host whose relay runs from a file that was then removed
    // ********************************************************************
    const { host, user } = await startAppWithSshHost({ relayBinary: binaries.current });
    await adaptersAreInstalledOn(host);
    const old = await startCompiledRelayOnHost(host, binaries.current);
    const workspace = await user.addsTheHost();
    // AND the workspace is connected, then the file of the relay is removed
    expectWorkspaceToBe(workspace, "connected");
    await programFileIsRemoved(old);

    // ********************************************************************
    // ** WHEN the user runs Check and repair
    // ********************************************************************
    const steps = await user.checksTheWorkspace(workspace);

    // ********************************************************************
    // ** THEN Claude Code's check says the relay was updated and must be restarted
    // ********************************************************************
    expectClaudeCodeCheckToFailSaying(steps, "must be restarted. Use Restart relay.");
    // AND it does not blame the download or the internet connection
    expectClaudeCodeCheckNotToBlameTheDownload(steps);
  },
);

test.skipIf(!compiled)("Restart relay recovers a relay whose file was removed", async () => {
  // ********************************************************************
  // ** GIVEN a connected host whose relay runs from a file that was then removed
  // ********************************************************************
  const { app, host, user } = await startAppWithSshHost({ relayBinary: binaries.current });
  await adaptersAreInstalledOn(host);
  const old = await startCompiledRelayOnHost(host, binaries.current);
  const workspace = await user.addsTheHost();
  await programFileIsRemoved(old);

  // ********************************************************************
  // ** WHEN the user uses Restart relay
  // ********************************************************************
  await user.restartsTheRelayOn(workspace);

  // ********************************************************************
  // ** THEN the host runs a new relay and the workspace is connected
  // ********************************************************************
  await expectHostRelayToHaveBeenReplaced(host, old);
  await expectWorkspaceListedAs(app, { workspace, state: "connected" });
  // AND Check and repair finds Claude Code starting
  expectAgentToStartAndAnswer(await user.checksTheWorkspace(workspace), "claude-code");
});

test.skipIf(!compiled)(
  "an idle relay whose file was removed is replaced when the app connects",
  async () => {
    // ********************************************************************
    // ** GIVEN a host whose idle relay runs from a file that was then removed
    // ********************************************************************
    const { host, user } = await startAppWithSshHost({ relayBinary: binaries.current });
    await adaptersAreInstalledOn(host);
    const old = await startCompiledRelayOnHost(host, binaries.current);
    await programFileIsRemoved(old);

    // ********************************************************************
    // ** WHEN the user adds the host as a workspace
    // ********************************************************************
    const workspace = await user.addsTheHost();

    // ********************************************************************
    // ** THEN the workspace is connected to a new relay
    // ********************************************************************
    expectWorkspaceToBe(workspace, "connected");
    await expectHostRelayToHaveBeenReplaced(host, old);
    // AND Claude Code starts
    expectAgentToStartAndAnswer(await user.checksTheWorkspace(workspace), "claude-code");
  },
);

test("a host that only has the older relay layout is upgraded when the app connects", async () => {
  // ********************************************************************
  // ** GIVEN a host whose relay of an earlier build sits in the folder named after the version alone
  // ********************************************************************
  const { host, user } = await startAppWithSshHost();
  const old = await startOldRelayOnHost(host, { version: VERSION, buildId: "an-earlier-build" });

  // ********************************************************************
  // ** WHEN the user adds the host as a workspace
  // ********************************************************************
  const workspace = await user.addsTheHost();

  // ********************************************************************
  // ** THEN the app's own relay file is installed in a folder of its own
  // ********************************************************************
  await expectProgramToBeOnHost(host.installedRelay);
  // AND the host runs a new relay and the workspace is connected to it
  await expectHostRelayToHaveBeenReplaced(host, old);
  expectWorkspaceToBe(workspace, "connected");
  // AND the older folder, which no relay runs from any more, is removed
  await expectFolderToBeRemovedFromHost(host.olderLayoutFolder);
});

test.skipIf(!compiled)(
  "relay folders no relay runs from are removed, and the folder of a relay left running is kept",
  async () => {
    // ********************************************************************
    // ** GIVEN a host with a working relay of an earlier build, and the file of an earlier release
    // ********************************************************************
    const { host, user } = await startAppWithSshHost({ relayBinary: binaries.current });
    const old = await startCompiledRelayOnHost(host, binaries.earlier);
    await old.startsWorkingSession();
    const unused = await anUnusedOlderReleaseIsOnTheHost(host);

    // ********************************************************************
    // ** WHEN the user adds the host as a workspace
    // ********************************************************************
    const workspace = await user.addsTheHost();

    // ********************************************************************
    // ** THEN the file of the earlier release is removed from the host
    // ********************************************************************
    expectWorkspaceToBe(workspace, "needs-relay-update");
    await expectFolderToBeRemovedFromHost(unused);
    // AND the working relay keeps its folder and its process
    await expectFolderToBeOnHost(host.olderLayoutFolder);
    await expectHostRelayToBeUntouched(host, old);
    // AND the app's own relay file is installed beside it
    await expectProgramToBeOnHost(host.installedRelay);
  },
);
