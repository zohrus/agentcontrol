import type { z } from "zod";
import * as c from "../config/index.ts";
import * as f from "../files/index.ts";
import * as i from "../ide/index.ts";
import * as s from "../sessions/index.ts";
import * as t from "../terminal/index.ts";
import * as w from "../workspace/index.ts";
import { UsageParams, UsageResult } from "../usage/index.ts";
import { DiffParams, DiffResult } from "../worktrees/index.ts";
import { RelayName as N } from "./names.ts";

/** Every request method the app may call on the relay, with its params and result schemas. */
export const RelayMethods = {
  [N.hello]: { params: w.HelloParams, result: w.HelloResult },
  [N.sessionsList]: { params: s.SessionsListParams, result: s.SessionsListResult },
  [N.sessionsCreate]: { params: s.SessionsCreateParams, result: s.SessionsCreateResult },
  [N.eventsSubscribe]: { params: s.EventsSubscribeParams, result: s.EventsSubscribeResult },
  [N.eventsRead]: { params: s.EventsReadParams, result: s.EventsReadResult },
  [N.prompt]: { params: s.PromptParams, result: s.AckResult },
  [N.permissionRespond]: { params: s.PermissionRespondParams, result: s.AckResult },
  [N.cancel]: { params: s.CancelParams, result: s.AckResult },
  [N.diff]: { params: DiffParams, result: DiffResult },
  [N.sessionsArchive]: { params: s.SessionsArchiveParams, result: s.SessionsArchiveResult },
  [N.sessionsResume]: { params: s.SessionsResumeParams, result: s.SessionsResumeResult },
  [N.workspaceCheck]: { params: w.WorkspaceCheckParams, result: w.WorkspaceCheckResult },
  [N.reposAdd]: { params: w.ReposAddParams, result: w.RepoInfo },
  [N.reposList]: { params: w.ReposListParams, result: w.ReposListResult },
  [N.reposDiscover]: { params: w.ReposDiscoverParams, result: w.ReposDiscoverResult },
  [N.reposSetSetup]: { params: w.ReposSetSetupParams, result: w.ReposSetSetupResult },
  [N.fsTree]: { params: f.FsSessionParams, result: f.FsTreeResult },
  [N.fsRead]: { params: f.FsReadParams, result: f.FsReadResult },
  [N.fsReadBytes]: { params: f.FsReadBytesParams, result: f.FsReadBytesResult },
  [N.fsWrite]: { params: f.FsWriteParams, result: f.FsWriteResult },
  [N.fsWatch]: { params: f.FsSessionParams, result: f.FsWatchResult },
  [N.usage]: { params: UsageParams, result: UsageResult },
  [N.configInspect]: { params: c.ConfigInspectParams, result: c.ConfigInspectResult },
  [N.configPlan]: { params: c.ConfigPlanParams, result: c.ConfigPlan },
  [N.configApply]: { params: c.ConfigApplyParams, result: c.ApplyResult },
  [N.configRollback]: { params: c.ConfigRollbackParams, result: c.ConfigRollbackResult },
  [N.configDrift]: { params: c.ConfigDriftParams, result: c.DriftReport },
  [N.terminalOpen]: { params: t.TerminalOpenParams, result: t.TerminalOpenResult },
  [N.terminalWrite]: { params: t.TerminalWriteParams, result: s.AckResult },
  [N.terminalResize]: { params: t.TerminalResizeParams, result: s.AckResult },
  [N.terminalClose]: { params: t.TerminalCloseParams, result: s.AckResult },
  [N.ideStatus]: { params: i.IdeStatusParams, result: i.IdeStatusResult },
  [N.ideStart]: { params: i.IdeStartParams, result: s.AckResult },
  [N.ideStop]: { params: i.IdeStopParams, result: s.AckResult },
  [N.ideRequest]: { params: i.IdeRequestParams, result: i.IdeRequestResult },
  [N.ideAck]: { params: i.IdeAckParams, result: s.AckResult },
  [N.ideClose]: { params: i.IdeCloseParams, result: s.AckResult },
  [N.ideSocketOpen]: { params: i.IdeSocketOpenParams, result: i.IdeSocketOpenResult },
  [N.ideSocketSend]: { params: i.IdeSocketMessageParams, result: s.AckResult },
} as const;

/** The name of a relay request method. */
export type RelayMethodName = keyof typeof RelayMethods;
/** The validated params type of a relay method. */
export type RelayParams<M extends RelayMethodName> = z.infer<(typeof RelayMethods)[M]["params"]>;
/** The validated result type of a relay method. */
export type RelayResult<M extends RelayMethodName> = z.infer<(typeof RelayMethods)[M]["result"]>;

/** Notifications the relay pushes to the app, with their params schemas. */
export const RelayNotifications = {
  [N.event]: s.EventNotificationParams,
  [N.sessionsChanged]: s.SessionsChangedParams,
  [N.fsChanged]: f.FsChangedParams,
  [N.terminalData]: t.TerminalDataParams,
  [N.terminalExit]: t.TerminalExitParams,
  [N.ideBody]: i.IdeBodyParams,
  [N.ideEnd]: i.IdeEndParams,
  [N.ideSocketMessage]: i.IdeSocketMessageParams,
  [N.ideSocketClosed]: i.IdeSocketClosedParams,
} as const;
