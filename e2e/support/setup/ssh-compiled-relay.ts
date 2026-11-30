import { chmod, copyFile, mkdir, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import { RelayName, VERSION } from "@agentcontrol/protocol";
import type { CheckStep } from "@agentcontrol/sdk";
import { onTestEnd } from "./cleanup.ts";
import { connectToDaemon, type OldRelay } from "./ssh-old-relay.ts";
import type { SshHost } from "./ssh-host.ts";
import { startsWorkingSession } from "./relay-working-session.ts";
import type { RelayClient } from "./relay-client.ts";

const mockAgentMain = join(import.meta.dir, "../mock-agent/main.ts");

/** The two agents' adapters as an earlier download left them: both run the host's mock agent. */
const ADAPTERS = [
  {
    folder: "claude-agent-acp@0.109.1",
    name: "@agentclientprotocol/claude-agent-acp",
    bin: "claude-agent-acp",
  },
  { folder: "codex-acp@2.9.0", name: "@agentclientprotocol/codex-acp", bin: "codex-acp" },
];

/** Writes the adapters into the host's relay folder, so no relay of the host has to download them. */
export async function adaptersAreInstalledOn(host: SshHost): Promise<void> {
  await host.mockAgent.writeScript();
  const source = `process.env.MOCK_AGENT_SCRIPT = ${JSON.stringify(host.mockAgent.scriptPath)};\nawait import(${JSON.stringify(mockAgentMain)});\n`;
  for (const adapter of ADAPTERS) {
    const folder = join(
      host.relayDataDir,
      "adapters",
      adapter.folder,
      "node_modules",
      adapter.name,
    );
    await mkdir(folder, { recursive: true });
    const manifest = { name: adapter.name, type: "module", bin: { [adapter.bin]: "index.js" } };
    await Bun.write(join(folder, "package.json"), JSON.stringify(manifest));
    await Bun.write(join(folder, "index.js"), source);
  }
}

/** A relay started from a compiled binary, in the layout and place an earlier app version used. */
export interface CompiledRelay extends OldRelay {
  /** Where its program file is. */
  readonly program: string;
  /** The relay's own checklist with the agents started, as "Check and repair" asks it. */
  checksTheAgents(): Promise<CheckStep[]>;
}

/**
 * Runs the host's relay daemon from a copy of the compiled `binary` at the place an app of an
 * earlier version installed it (`relay/<version>/agentcontrol-relay`), able to run the mock agent.
 */
export async function startCompiledRelayOnHost(
  host: SshHost,
  binary: string,
): Promise<CompiledRelay> {
  const program = join(host.remoteRoot, "relay", VERSION, "agentcontrol-relay");
  await mkdir(dirname(program), { recursive: true });
  await copyFile(binary, program);
  await chmod(program, 0o755);
  const env = {
    HOME: host.home,
    AGENTCONTROL_AGENT_MOCK_CMD: JSON.stringify([process.execPath, mockAgentMain]),
    MOCK_AGENT_SCRIPT: host.mockAgent.scriptPath,
  };
  const daemon = Bun.spawn([program, "daemon", "--data-dir", host.relayDataDir], {
    env,
    stdout: "ignore",
    stderr: "ignore",
  });
  onTestEnd(async () => {
    daemon.kill();
    await daemon.exited;
  });
  const client = await connectToDaemon(host);
  return relayOf({ host, program, pid: daemon.pid, client });
}

function relayOf(parts: {
  host: SshHost;
  program: string;
  pid: number;
  client: RelayClient;
}): CompiledRelay {
  const { host, program, pid, client } = parts;
  return {
    version: VERSION,
    pid,
    program,
    startsWorkingSession: () =>
      startsWorkingSession({ client, mockAgent: host.mockAgent, repoPath: host.repoPath }),
    endsTheWork: async (sessionId) => {
      await client.call(RelayName.cancel, { sessionId });
    },
    checksTheAgents: async () =>
      (await client.call(RelayName.workspaceCheck, { agents: true })).steps,
  };
}

/** The relay's program file is removed from the host while the relay runs from it. */
export async function programFileIsRemoved(relay: { program: string }): Promise<void> {
  await rm(relay.program);
}

/** A host with its adapters downloaded and a relay of `binary` working on a session. */
export async function startBusyCompiledRelayOnHost(
  host: SshHost,
  binary: string,
): Promise<CompiledRelay> {
  await adaptersAreInstalledOn(host);
  const relay = await startCompiledRelayOnHost(host, binary);
  await relay.startsWorkingSession();
  return relay;
}
