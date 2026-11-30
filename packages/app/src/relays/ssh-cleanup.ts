import { remoteWord } from "./ssh-quote.ts";
import { runSsh, type SshDestination } from "./ssh-run.ts";

/**
 * The shell script that removes the relay folders nobody runs from. Kept: the folder named `keep`,
 * and the folder of the relay daemon that runs now (its executable, read from /proc). When a daemon
 * runs but its executable cannot be read (no /proc), nothing is removed: a folder is deleted only
 * when it is known to be unused.
 */
function cleanupScript(options: { root: string; dataDir: string; keep: string }): string {
  const { root, dataDir, keep } = options;
  return [
    `relays=${remoteWord(`${root}/relay`)}`,
    `pid=$(cat ${remoteWord(`${dataDir}/relay.pid`)} 2>/dev/null)`,
    "inuse=",
    // A process of another user cannot be signalled, but it exists: it counts as running.
    'if [ -n "$pid" ] && { kill -0 "$pid" 2>/dev/null || [ -e "/proc/$pid" ]; }; then',
    '  inuse=$(readlink "/proc/$pid/exe" 2>/dev/null) || exit 0',
    "fi",
    'for dir in "$relays"/*/; do',
    '  dir="${dir%/}"',
    `  [ "\${dir##*/}" = ${remoteWord(keep)} ] && continue`,
    '  case "$inuse" in "$dir"/*) continue ;; esac',
    '  rm -rf "$dir"',
    "done",
    "exit 0",
  ].join("\n");
}

/** Removes the relay folders on the host that no running relay uses, except the one named `keep`. */
export async function removeUnusedRelayFolders(options: {
  destination: SshDestination;
  root: string;
  dataDir: string;
  keep: string;
}): Promise<void> {
  const { destination, ...rest } = options;
  await runSsh({ destination, script: cleanupScript(rest) });
}
