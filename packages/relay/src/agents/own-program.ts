import { existsSync } from "node:fs";

/**
 * Why a relay whose own program file is gone cannot start an agent. The relay starts its adapters
 * and their installs with its own executable, so once the file was replaced or removed under the
 * running process (on Linux its path then reads "... (deleted)"), nothing it starts can work until
 * it is started again from the file that is there now.
 */
const OWN_PROGRAM_GONE =
  "The relay on this workspace was updated while it was running and must be restarted. Use Restart relay.";

/** True when the file this relay runs from no longer exists at the path it was started from. */
export function ownProgramGone(): boolean {
  return !existsSync(process.execPath);
}

/** Throws the plain reason when the relay can no longer start anything with its own executable. */
export function requireOwnProgram(): void {
  if (ownProgramGone()) throw new Error(OWN_PROGRAM_GONE);
}
