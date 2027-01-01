import type { AgentKind, RepoInfo, ReposDiscoverResult } from "@agentcontrol/protocol";

/** What the user asked for when pressing Start. */
export type NewSessionRequest = {
  /** The workspace (machine) the session runs on. */
  workspaceId: string;
  agent: AgentKind;
  repoPath: string;
  /** The branch to start from; left out, the session starts from the latest trunk on the remote. */
  baseBranch?: string | undefined;
};

/** A machine a session can be started on. */
export type WorkspaceChoice = { id: string; label: string; connected: boolean };

export type NewSessionDialogProps = {
  /** Where sessions can run; the choice is only offered when there is more than one. */
  workspaces: readonly WorkspaceChoice[];
  /** The chosen workspace, whose repositories and agents `repos` and `agents` are. */
  workspaceId: string;
  onWorkspaceChange: (id: string) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  repos: readonly RepoInfo[];
  agents: readonly AgentKind[];
  onStart: (request: NewSessionRequest) => void;
  /**
   * Looks for git repositories on the chosen workspace's machine. Resolves to undefined when the
   * search failed; the dialog then offers only the repositories it knows.
   */
  onDiscover: () => Promise<ReposDiscoverResult | undefined>;
  /**
   * The user picked a repository found on the machine, or typed a folder path to add. The new repo should appear in `repos`;
   * resolves to its path, or to undefined when it could not be added (the user has been told).
   */
  onAddRepository: (path: string) => Promise<string | undefined>;
};
