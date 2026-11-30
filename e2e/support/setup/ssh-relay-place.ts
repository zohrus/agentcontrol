import { createHash } from "node:crypto";
import { join } from "node:path";
import { VERSION } from "@agentcontrol/protocol";

/** The folder of relay builds on a host: one folder per build, named after version and contents. */
export const relayFoldersOn = (remoteRoot: string): string => join(remoteRoot, "relay");

/** Where the app puts this relay file on a host: `<version>-<first 12 of its sha256>/agentcontrol-relay`. */
export async function placeOfRelayOn(remoteRoot: string, file: string): Promise<string> {
  const bytes = new Uint8Array(await Bun.file(file).arrayBuffer());
  const checksum = createHash("sha256").update(bytes).digest("hex");
  return join(
    relayFoldersOn(remoteRoot),
    `${VERSION}-${checksum.slice(0, 12)}`,
    "agentcontrol-relay",
  );
}
