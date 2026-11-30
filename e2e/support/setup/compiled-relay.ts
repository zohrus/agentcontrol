import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildIdentity } from "@agentcontrol/protocol/build-id";

const relayMain = join(import.meta.dir, "../../../packages/relay/src/main.ts");

/**
 * The relay this app is built with and one built before an update of the same version, both
 * compiled; `compiled` is false (and the paths empty) when this machine cannot compile.
 */
export function compileCurrentAndEarlierRelay(): {
  compiled: boolean;
  binaries: { current: string; earlier: string };
} {
  const current = compileRelayForThisMachine();
  const earlier = compileRelayForThisMachine({ builtFrom: "built-before-the-update" });
  const compiled = current !== undefined && earlier !== undefined;
  return { compiled, binaries: { current: current ?? "", earlier: earlier ?? "" } };
}

/**
 * Compiles the relay into a single executable for this machine's own system and CPU (the ssh host
 * in tests is this machine), as `bun run build` does for a release. `builtFrom` is the build it
 * says it was made from, to look like an earlier release (the app's own build by default).
 * Undefined, with the reason printed, when the compiler cannot run here.
 */
export function compileRelayForThisMachine(
  options: { builtFrom?: string } = {},
): string | undefined {
  const folder = mkdtempSync(join(tmpdir(), "agentcontrol-compiled-relay-"));
  process.on("exit", () => {
    rmSync(folder, { recursive: true, force: true });
  });
  const outfile = join(folder, "agentcontrol-relay");
  const target = `bun-${process.platform}-${process.arch}`;
  const build = Bun.spawnSync([
    "bun",
    "build",
    "--compile",
    `--target=${target}`,
    // As the release build does: the binary says which code it was built from.
    "--define",
    `AGENTCONTROL_BUILD_ID=${JSON.stringify(options.builtFrom ?? buildIdentity())}`,
    relayMain,
    "--outfile",
    outfile,
  ]);
  if (build.exitCode === 0) return outfile;
  console.log(
    `skipping the compiled relay test: bun could not compile for ${target}: ${build.stderr.toString().trim()}`,
  );
  return undefined;
}
