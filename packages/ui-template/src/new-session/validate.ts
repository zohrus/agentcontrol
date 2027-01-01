import type { AgentKind } from "@agentcontrol/protocol";

export type DraftField = "repo" | "branch" | "agent";
export type Draft = { repoPath: string; baseBranch: string; agent: AgentKind | "" };
export type DraftErrors = Partial<Record<DraftField, string>>;

const fields: readonly DraftField[] = ["repo", "branch", "agent"];

function repoError({ repoPath }: Draft): string | undefined {
  return repoPath === "" ? "Choose a repository to work in." : undefined;
}

/** The branch is optional: empty means "the latest trunk on the remote". */
function branchError({ baseBranch }: Draft): string | undefined {
  return /\s/.test(baseBranch.trim()) ? "A branch name cannot contain spaces." : undefined;
}

function agentError({ agent }: Draft): string | undefined {
  return agent === "" ? "Choose which agent should do the work." : undefined;
}

/** Plain-language problems with the draft, per field; an empty object means it can start. */
export function validateDraft(draft: Draft): DraftErrors {
  const found: Record<DraftField, string | undefined> = {
    repo: repoError(draft),
    branch: branchError(draft),
    agent: agentError(draft),
  };
  return Object.fromEntries(fields.flatMap((f) => (found[f] ? [[f, found[f]]] : [])));
}

/** Keeps only the errors of fields the user has already touched. */
export function onlyTouched(errors: DraftErrors, touched: readonly DraftField[]): DraftErrors {
  return Object.fromEntries(touched.flatMap((f) => (errors[f] ? [[f, errors[f]]] : [])));
}
