import { access, readlink, realpath } from "node:fs/promises";
import type { CheckStep } from "@agentcontrol/sdk";
import { eventually } from "../setup/eventually.ts";
import type { SshHost } from "../setup/ssh-host.ts";

const existsAt = (path: string): Promise<boolean> =>
  access(path).then(
    () => true,
    () => false,
  );

function stepOf(steps: CheckStep[], id: string): CheckStep {
  const found = steps.find((step) => step.id === id);
  if (found === undefined) {
    const known = steps.map((step) => step.id).join(", ");
    throw new Error(`expected the checklist to have the step "${id}", but it has: ${known}`);
  }
  return found;
}

/** The checklist's step for the agent passed, as the user sees it in "Check and repair". */
export function expectAgentToStartAndAnswer(steps: CheckStep[], agent: "claude-code" | "codex") {
  const step = stepOf(steps, `agent-${agent}`);
  if (step.status !== "ok") {
    throw new Error(
      `expected "${step.label}" to pass, but it ${step.status}: ${JSON.stringify(step.detail)}`,
    );
  }
}

/** The checklist's step for Claude Code failed, and its reason says this. */
export function expectClaudeCodeCheckToFailSaying(steps: CheckStep[], saying: string): void {
  const step = stepOf(steps, "agent-claude-code");
  if (step.status !== "failed" || !step.detail?.includes(saying)) {
    const found = `${step.status}: ${JSON.stringify(step.detail)}`;
    throw new Error(`expected "${step.label}" to fail saying "${saying}", but it ${found}`);
  }
}

/** The checklist's step for Claude Code does not blame the download or the internet connection. */
export function expectClaudeCodeCheckNotToBlameTheDownload(steps: CheckStep[]): void {
  const detail = stepOf(steps, "agent-claude-code").detail ?? "";
  if (/downloaded|internet/.test(detail)) {
    throw new Error(
      `expected the Claude Code check not to blame the download or the internet, but it says ${JSON.stringify(detail)}`,
    );
  }
}

/** The program file at this path is on the host. */
export async function expectProgramToBeOnHost(path: string): Promise<void> {
  if (!(await existsAt(path))) {
    throw new Error(`expected the relay file ${path} to be on the host, but it is not`);
  }
}

/** The relay folder at this path is gone from the host, soon after the app connected. */
export async function expectFolderToBeRemovedFromHost(folder: string): Promise<void> {
  await eventually(
    `expected the old relay folder ${folder} to be removed from the host`,
    async () => ((await existsAt(folder)) ? "it is still there" : undefined),
    30_000,
  );
}

/** The relay folder at this path is still on the host. */
export async function expectFolderToBeOnHost(folder: string): Promise<void> {
  if (!(await existsAt(folder))) {
    throw new Error(`expected the folder ${folder} to be on the host, but it is gone`);
  }
}

function isRunning(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    // A process of another user cannot be signalled, but it still runs.
    return (error as NodeJS.ErrnoException).code === "EPERM";
  }
}

/** The relay that was running before is gone: its process no longer exists. */
export async function expectOldRelayToBeGone(old: { pid: number }): Promise<void> {
  await eventually(
    `expected the old relay (pid ${String(old.pid)}) to be gone from the host`,
    () => Promise.resolve(isRunning(old.pid) ? "its process still runs" : undefined),
    30_000,
  );
}

/** The relay running on the host runs from the program file in the app's own folder. */
export async function expectHostRelayToRunFromTheAppsFolder(host: SshHost): Promise<void> {
  await eventually(
    `expected the host's relay to run from ${host.installedRelay}`,
    async () => {
      const pid = await host.relayPid();
      const link = pid === undefined ? "" : `/proc/${String(pid)}/exe`;
      const exe = await readlink(link).catch(() => "nothing");
      const wanted = await realpath(host.installedRelay).catch(() => host.installedRelay);
      return exe === wanted ? undefined : `it runs from ${exe}`;
    },
    30_000,
  );
}
