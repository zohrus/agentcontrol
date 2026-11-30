# A relay binary on an ssh host is never replaced while a relay may run from it

Date: 30 Nov 2026. Status: decided.

## What went wrong

On a real Linux host, both agent checks of "Check and repair" failed with "The Claude Code adapter has
not been downloaded yet and could not start. Check your internet connection ... ENOENT ... posix_spawn
'.../.agentcontrol/relay/0.1.0/agentcontrol-relay (deleted)'".

The relay is one compiled program that starts things with its own executable (`process.execPath`): `bun install`
for an adapter (`agents/install.ts`), the `runtime` script that starts an adapter (`agents/launcher.ts`) and its own
daemon (`daemon/bridge.ts`). The app installed it at `relay/<version>/agentcontrol-relay`, a path that depends on
the version only, so a newer build of the same version replaced the file under a relay that was still running (a
busy relay is left running on purpose, see `2026-11-24-relay-build-identity.md`). On Linux the running process then
reads its own path as "... (deleted)" and nothing it starts can work. The adapter was reported as "not downloaded"
only because the failing step happened to be the install.

Reproduced with a compiled relay of an earlier build left working on the host while the app installed its own:
`exec: .../relay/0.1.0/agentcontrol-relay (deleted): not found` from the adapter's `runtime` script.

## Decision

- **A build never replaces the file of another.** The app installs the relay at
  `~/.agentcontrol/relay/<version>-<first 12 characters of the file's sha256>/agentcontrol-relay`, written under a
  temporary name and renamed into place, and skips the upload when that exact file is there. The checksum of the file
  is used, not the build identity: it is the identity of the bytes, so it also separates builds of the same sources
  (another compiler) and a dev `dist/` that is older than the checkout (the reconnect that ignores a stale `dist/`).
  The relay's `buildIdentity` still decides whether a running relay is the app's own.
- **Old folders are removed when nobody runs from them.** After every install the app runs one remote script that
  removes every folder under `relay/` except the one it just installed and the one the running relay daemon (pid in
  `relay-data/relay.pid`) executes from (`/proc/<pid>/exe`). When a daemon runs but its executable cannot be read, nothing is
  removed. A relay that was just replaced leaves its folder for the next connection, which always follows. A
  host with only the old `relay/<version>/` layout is handled the same way: the new file is installed beside it,
  the old relay is replaced as any stale one when idle (and its folder removed on the next connection), or left
  running with its folder when busy.
- **Restart relay works when the file is gone.** `stopRelay` runs the installed binary's `stop` (by pid from the data
  folder), whatever the daemon's own file looks like. When that binary is missing, Restart relay installs it again and
  stops the daemon with it.
- **A relay whose own file is gone says so.** `agents/own-program.ts`: when `process.execPath` no longer exists, starting
  an adapter fails with "The relay on this workspace was updated while it was running and must be restarted. Use
  Restart relay." before anything is spawned, so the "not downloaded ... internet connection" text is left for installs
  that really failed. `relay/hello` then reports the build as `<build>+program-gone` (`PROGRAM_GONE_SUFFIX` in
  `@agentcontrol/protocol/build-id`). That is the existing string field, so there is no schema or wire change: the app sees
  a different build and replaces an idle relay like any stale one, or tells the user a busy one was left running and that
  Restart relay ends it.

## Not done

- Two apps with different builds that use the same host replace each other's relay anyway; the folder cleanup of
  one can remove a folder the other has just installed and not started yet (it installs it again on its next
  connection). No lock or grace period.
- A relay that runs on this Mac and whose file is replaced by an update at the same path keeps working (the path
  exists and holds the new file); the same-build check applies as before. Only a removed path is detected.
- Not tried on the real host of the report; only against a private sshd with compiled relays.
