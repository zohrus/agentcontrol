import { RelayName as N } from "@agentcontrol/protocol";
import { PROGRAM_GONE_SUFFIX } from "@agentcontrol/protocol/build-id";
import { join } from "node:path";
import { availableAgents, type HostEnv, ownProgramGone } from "../agents/index.ts";
import { checkWorkspace, discoverRepos, diskFs, type RepoStore } from "../repos/index.ts";
import type { Handlers } from "../rpc/index.ts";

type WorkspaceMethods =
  | typeof N.hello
  | typeof N.workspaceCheck
  | typeof N.reposAdd
  | typeof N.reposList
  | typeof N.reposDiscover
  | typeof N.reposSetSetup;

const DISCOVER_BUDGET_MS = 3000;
const DISCOVER_CAP = 500;

/** `~` and `~/x` mean the home folder, as in a shell; the relay is the one that knows it. */
function withHome(path: string, home: string): string {
  return path === "~" || path.startsWith("~/") ? join(home, path.slice(1)) : path;
}

async function addRepo(repos: RepoStore, path: string) {
  const { repoId, defaultBranch, path: root } = await repos.add(path);
  return { repoId, defaultBranch, path: root };
}

async function discoverIn(home: string, repos: RepoStore) {
  const known = new Set((await repos.list()).map((repo) => repo.path));
  const budgetMs = DISCOVER_BUDGET_MS;
  return discoverRepos({ fs: diskFs, home, known, now: Date.now, budgetMs, cap: DISCOVER_CAP });
}

/** The methods about the machine itself: hello, setup checklist, registered repos. */
export function workspaceHandlers(call: {
  repos: RepoStore;
  env: HostEnv;
  normaliserVersion: number;
  relayVersion: string;
  buildId: string;
  /** The user's home folder on this machine, where repositories are looked for. */
  home: string;
}): Pick<Handlers, WorkspaceMethods> {
  const { repos, env, normaliserVersion, relayVersion, buildId, home } = call;
  return {
    [N.hello]: () =>
      Promise.resolve({
        relayVersion,
        buildId: ownProgramGone() ? `${buildId}${PROGRAM_GONE_SUFFIX}` : buildId,
        normaliserVersion,
        agents: availableAgents(env),
      }),
    [N.workspaceCheck]: ({ agents }) => checkWorkspace(env, { withAgents: agents }),
    [N.reposAdd]: async ({ path }) => addRepo(repos, withHome(path, home)),
    [N.reposList]: async () => ({ repos: await repos.list() }),
    [N.reposDiscover]: () => discoverIn(home, repos),
    [N.reposSetSetup]: async ({ repoId, setup }) => {
      await repos.setSetup(repoId, setup);
      return {};
    },
  };
}
