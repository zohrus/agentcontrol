import { z } from "zod";
import { AgentKind, RepoId } from "../ids/index.ts";

const Empty = z.object({});

/** Params of relay/hello. */
export const HelloParams = z.object({ clientVersion: z.string() });
/**
 * Result of relay/hello: the relay's version, the agents it can run, and the version of the
 * translation that makes `updates` and `tool` of events (it goes up whenever that output changes,
 * so the app knows which events it saved are stale).
 */
export const HelloResult = z.object({
  relayVersion: z.string(),
  /**
   * Which code the relay runs (a hash, see `buildIdentity`), where the version cannot tell: every
   * commit of a release has the same version. Absent from a relay older than this field, which
   * is then taken to be other code than the app's.
   */
  buildId: z.string().optional(),
  /** Absent from a relay of an older release: the app then knows nothing to re-read. */
  normaliserVersion: z.number().int().positive().optional(),
  agents: z.array(AgentKind),
});

/** One step of the workspace setup checklist. */
export const CheckStep = z.object({
  id: z.string(),
  label: z.string(),
  status: z.enum(["ok", "failed", "skipped"]),
  detail: z.string().optional(),
});
/**
 * Params of relay/workspace.check. With `agents` the check also starts each configured agent for an
 * ACP handshake (no prompt, no tokens), which is slower than the machine checks alone.
 */
export const WorkspaceCheckParams = z.object({ agents: z.boolean().optional() });
/** Result of relay/workspace.check. */
export const WorkspaceCheckResult = z.object({ steps: z.array(CheckStep) });

/** How a repo's worktrees are prepared: files to copy and an optional setup script. */
export const RepoSetup = z.object({
  copyFiles: z.array(z.string()).default([".env*"]),
  setupScript: z.string().optional(),
});
export type RepoSetup = z.infer<typeof RepoSetup>;

/** A repository registered with the relay. */
export const RepoInfo = z.object({
  repoId: RepoId,
  path: z.string(),
  defaultBranch: z.string(),
});
export type RepoInfo = z.infer<typeof RepoInfo>;

/** Params of relay/repos.add. */
export const ReposAddParams = z.object({ path: z.string() });
/** Params of relay/repos.list. */
export const ReposListParams = Empty;
/** Result of relay/repos.list: each repo with its worktree setup. */
export const ReposListResult = z.object({
  repos: z.array(RepoInfo.extend({ setup: RepoSetup })),
});

/** Params of relay/repos.discover. */
export const ReposDiscoverParams = Empty;
/** A git repository found on the machine by looking in the usual places, not registered yet. */
export const DiscoveredRepo = z.object({
  path: z.string(),
  /** The folder's own name. */
  name: z.string(),
  /** When `.git/HEAD` (else the folder) last changed, in milliseconds since 1970; for ordering. */
  modifiedAt: z.number(),
  /** The relay already has this repository registered. */
  known: z.boolean(),
});
export type DiscoveredRepo = z.infer<typeof DiscoveredRepo>;
/** Result of relay/repos.discover: newest first; `truncated` when the time or count limit stopped the search. */
export const ReposDiscoverResult = z.object({
  repos: z.array(DiscoveredRepo),
  truncated: z.boolean(),
});
export type ReposDiscoverResult = z.infer<typeof ReposDiscoverResult>;

/** Params of relay/repos.setSetup. */
export const ReposSetSetupParams = z.object({ repoId: RepoId, setup: RepoSetup });
/** Result of relay/repos.setSetup. */
export const ReposSetSetupResult = Empty;

export type HelloParams = z.infer<typeof HelloParams>;
export type HelloResult = z.infer<typeof HelloResult>;
export type CheckStep = z.infer<typeof CheckStep>;
export type WorkspaceCheckResult = z.infer<typeof WorkspaceCheckResult>;
export type ReposAddParams = z.infer<typeof ReposAddParams>;
export type ReposListResult = z.infer<typeof ReposListResult>;
export type ReposSetSetupParams = z.infer<typeof ReposSetSetupParams>;
