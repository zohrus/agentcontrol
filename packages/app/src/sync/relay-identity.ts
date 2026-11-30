import { VERSION } from "@agentcontrol/protocol";
import { buildIdentity, PROGRAM_GONE_SUFFIX } from "@agentcontrol/protocol/build-id";

/** The relay's own program file was replaced or removed while it ran: it cannot start agents. */
const PROGRAM_GONE_REASON =
  "The relay was updated while it was running, so it can no longer start agents.";

/** What a relay says it is: its release, and the code it runs (absent from a relay that predates it). */
export interface RelayIdentity {
  version: string;
  build: string | undefined;
}

/**
 * How the relay differs from the app, in plain words, or undefined when it is the app's own. A
 * version number alone cannot tell: every commit of a release has the same one, so a relay that
 * was started before the app's code was updated looks current but answers requests the old way.
 */
export function relayMismatch(relay: RelayIdentity): string | undefined {
  if (relay.version !== VERSION) {
    return `The relay is version ${relay.version}, but this app is version ${VERSION}.`;
  }
  return buildMismatch(relay.build);
}

/** How the relay's build differs from the app's own, in plain words, or undefined when it is the same. */
function buildMismatch(build: string | undefined): string | undefined {
  if (build?.endsWith(PROGRAM_GONE_SUFFIX)) return PROGRAM_GONE_REASON;
  const own = buildIdentity();
  if (build === own) return undefined;
  const theirs = build === undefined ? "an older one that reports none" : build;
  return `The relay runs other code than this app, although both are version ${VERSION} (relay build ${theirs}, app build ${own}). It was probably started before the app was updated.`;
}
