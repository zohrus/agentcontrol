import { INSPECT_SCRIPT, parseHostInfo } from "./host-info.ts";
import { forwardOverSsh } from "./ssh-forward.ts";
import { explainSsh } from "./ssh-failure.ts";
import { type InstallPlace, installRelayBinary } from "./ssh-install.ts";
import { remoteWord, shellQuote } from "./ssh-quote.ts";
import { runSsh, runSshOrFail, type SshDestination, sshArgv } from "./ssh-run.ts";
import type { WorkspaceTarget } from "./target.ts";

export interface SshTargetOptions extends SshDestination {
  /** The version of the relay this app runs; its binary's folder name starts with it. */
  version: string;
  /** Where on the host AgentControl keeps its files. Default `~/.agentcontrol`. */
  root?: string;
}

/** `env PATH=...` in front of the relay, when a PATH is to be set. */
const withPath = (path: string | undefined): string[] =>
  path === undefined ? [] : ["env", shellQuote(`PATH=${path}`)];

const LOGIN_PATH_SCRIPT = `"\${SHELL:-/bin/sh}" -lc 'printf "AGENTCONTROL_PATH=%s" "$PATH"'`;

/** The PATH of the user's login shell on the host; a profile's chatter before it is ignored. */
async function readLoginPath(destination: SshDestination): Promise<string | undefined> {
  const result = await runSsh({ destination, script: LOGIN_PATH_SCRIPT });
  const found = /AGENTCONTROL_PATH=([^\n]*)$/.exec(result.stdout);
  return found?.[1] === "" ? undefined : found?.[1];
}

/**
 * The relay file this app installed on the host in this run: bridges and stops run that file, and
 * a build's file is never replaced by another's (see `installRelayBinary`).
 */
function installedRelay(options: { destination: SshDestination; root: string; version: string }) {
  let place: InstallPlace | undefined;
  return {
    /** The file as one word for the remote shell. */
    word: (): string => {
      if (place === undefined) throw new Error("The relay is not installed on the host yet.");
      return remoteWord(place.binary);
    },
    install: async (localPath: string): Promise<{ installed: boolean }> => {
      const done = await installRelayBinary({ ...options, localPath });
      place = done.place;
      return { installed: done.installed };
    },
  };
}

/** A workspace on another machine, reached with the system `ssh` (config, keys and agent as usual). */
export function sshTarget(options: SshTargetOptions): WorkspaceTarget {
  const { host, configFile, version, root = "~/.agentcontrol" } = options;
  const destination: SshDestination = { host, configFile };
  const relay = installedRelay({ destination, root, version });
  const inDataDir = ["--data-dir", remoteWord(`${root}/relay-data`)];
  return {
    kind: "ssh",
    bridgeCommand: (settings) => [
      ...sshArgv(destination),
      ...withPath(settings?.path),
      relay.word(),
      "--stdio",
      ...inDataDir,
    ],
    loginPath: () => readLoginPath(destination),
    inspect: async () => parseHostInfo(await runSshOrFail({ destination, script: INSPECT_SCRIPT })),
    install: relay.install,
    forwardPort: (remotePort) => forwardOverSsh({ destination, remotePort }),
    stopRelay: async () => {
      await runSshOrFail({ destination, script: [relay.word(), "stop", ...inDataDir].join(" ") });
    },
    explainFailure: (stderr) => explainSsh({ stderr, host }),
  };
}
