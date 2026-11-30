import { runSsh, runSshOrFail, type SshDestination } from "./ssh-run.ts";
import { removeUnusedRelayFolders } from "./ssh-cleanup.ts";
import { remoteWord } from "./ssh-quote.ts";

const CHECKSUM_LENGTH = 12;

async function sha256Of(path: string): Promise<string> {
  const hasher = new Bun.CryptoHasher("sha256");
  for await (const chunk of Bun.file(path).stream()) hasher.update(chunk);
  return hasher.digest("hex");
}

/** The checksum of the file already on the host, if there is one. */
async function installedChecksum(destination: SshDestination, remotePath: string): Promise<string> {
  const file = remoteWord(remotePath);
  const script = `sha256sum ${file} 2>/dev/null || shasum -a 256 ${file} 2>/dev/null`;
  const result = await runSsh({ destination, script });
  return result.stdout.trim().split(/\s+/)[0] ?? "";
}

/**
 * Stores the file on the host at `remotePath`: written beside it first and renamed into place, so a
 * relay that is running or starting never sees half a file.
 */
async function upload(options: {
  destination: SshDestination;
  localPath: string;
  remotePath: string;
}): Promise<void> {
  const { destination, localPath, remotePath } = options;
  const final = remoteWord(remotePath);
  const part = remoteWord(`${remotePath}.${crypto.randomUUID().slice(0, 8)}.part`);
  const folder = remoteWord(remotePath.slice(0, remotePath.lastIndexOf("/")));
  const script = `mkdir -p ${folder} && cat > ${part} && chmod 755 ${part} && mv -f ${part} ${final}`;
  await runSshOrFail({ destination, script, input: Bun.file(localPath) });
}

const BINARY_NAME = "agentcontrol-relay";

/** Where on the host this exact file lives. */
export interface InstallPlace {
  /** The folder's name under `<root>/relay/`: `<version>-<first 12 characters of the checksum>`. */
  folder: string;
  binary: string;
  checksum: string;
}

/**
 * The place for this file: a folder named after the version and what the file holds, so one build
 * never replaces the file of another. A relay that is still running needs its own file: once that
 * is replaced, the relay can no longer start anything with its own executable (its adapters).
 */
async function placeFor(options: {
  localPath: string;
  root: string;
  version: string;
}): Promise<InstallPlace> {
  const { localPath, root, version } = options;
  const checksum = await sha256Of(localPath);
  const folder = `${version}-${checksum.slice(0, CHECKSUM_LENGTH)}`;
  return { folder, binary: `${root}/relay/${folder}/${BINARY_NAME}`, checksum };
}

/**
 * Copies the relay binary to its own place on the host unless an identical one is already there,
 * then removes the folders of builds that no relay runs from (see `removeUnusedRelayFolders`).
 */
export async function installRelayBinary(options: {
  destination: SshDestination;
  localPath: string;
  root: string;
  version: string;
}): Promise<{ installed: boolean; place: InstallPlace }> {
  const { destination, localPath, root, version } = options;
  const place = await placeFor({ localPath, root, version });
  const there = (await installedChecksum(destination, place.binary)) === place.checksum;
  if (!there) await upload({ destination, localPath, remotePath: place.binary });
  // After the install, so the folders of a relay that was stopped meanwhile go on the next connection.
  const dataDir = `${root}/relay-data`;
  await removeUnusedRelayFolders({ destination, root, dataDir, keep: place.folder });
  return { installed: !there, place };
}
