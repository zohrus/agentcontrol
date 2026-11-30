import { startBusyCompiledRelayOnHost } from "./ssh-compiled-relay.ts";
import { startAppWithSshHost } from "./start-app-with-ssh-host.ts";

/**
 * An app of the build in `binaries.current` with an ssh host whose relay of an earlier build, in
 * the older layout, is working on a session with its adapters downloaded.
 */
export async function startAppWithHostRunningABusyOlderRelay(binaries: {
  current: string;
  earlier: string;
}) {
  const started = await startAppWithSshHost({ relayBinary: binaries.current });
  const old = await startBusyCompiledRelayOnHost(started.host, binaries.earlier);
  return { ...started, old };
}
