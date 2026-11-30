import { rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { SshHost } from "./ssh-host.ts";

/** A relay file of an earlier release is on the host, and no relay runs from it. Returns its folder. */
export async function anUnusedOlderReleaseIsOnTheHost(host: SshHost): Promise<string> {
  const folder = join(host.relayFolders, "0.0.1-0123456789ab");
  await Bun.write(join(folder, "agentcontrol-relay"), "#!/bin/sh\nexit 1\n");
  return folder;
}

/** Another app on the same host cleaned up: the folder this app installed its relay into is gone. */
export async function theAppsRelayFolderIsRemovedFromHost(host: SshHost): Promise<void> {
  await rm(dirname(host.installedRelay), { recursive: true, force: true });
}
