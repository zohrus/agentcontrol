import { RelayName as N } from "@agentcontrol/protocol";
import { PROGRAM_GONE_SUFFIX } from "@agentcontrol/protocol/build-id";
import { availableAgents, type HostEnv, ownProgramGone } from "../agents/index.ts";
import { checkWorkspace, type RepoStore } from "../repos/index.ts";
import type { Handlers } from "../rpc/index.ts";

type WorkspaceMethods =
  | typeof N.hello
  | typeof N.workspaceCheck
  | typeof N.reposAdd
  | typeof N.reposList
  | typeof N.reposSetSetup;

/** The methods about the machine itself: hello, setup checklist, registered repos. */
export function workspaceHandlers(call: {
  repos: RepoStore;
  env: HostEnv;
  normaliserVersion: number;
  relayVersion: string;
  buildId: string;
}): Pick<Handlers, WorkspaceMethods> {
  const { repos, env, normaliserVersion, relayVersion, buildId } = call;
  return {
    [N.hello]: () =>
      Promise.resolve({
        relayVersion,
        buildId: ownProgramGone() ? `${buildId}${PROGRAM_GONE_SUFFIX}` : buildId,
        normaliserVersion,
        agents: availableAgents(env),
      }),
    [N.workspaceCheck]: ({ agents }) => checkWorkspace(env, { withAgents: agents }),
    [N.reposAdd]: async ({ path }) => {
      const { repoId, defaultBranch, path: root } = await repos.add(path);
      return { repoId, defaultBranch, path: root };
    },
    [N.reposList]: async () => ({ repos: await repos.list() }),
    [N.reposSetSetup]: async ({ repoId, setup }) => {
      await repos.setSetup(repoId, setup);
      return {};
    },
  };
}
