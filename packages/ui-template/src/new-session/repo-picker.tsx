import type { RepoInfo, ReposDiscoverResult } from "@agentcontrol/protocol";
import { inputClass } from "../components/index.ts";
import { type Combo, optionId, RepoList } from "./repo-list.tsx";
import { optionsOf } from "./repo-options.ts";
import type { DraftForm } from "./use-draft.ts";
import { type Discovery, useDiscovery } from "./use-discovery.ts";
import { useRepoCombobox } from "./use-repo-combobox.ts";

/** One quiet line under the field; its text changes, the line stays, so nothing below moves. */
function hintOf(found: Discovery): string {
  if (found.loading) return "Looking for repositories…";
  if (found.truncated) {
    return "Showing the first repositories found. Type a folder path to add another.";
  }
  return "Type to filter, or type a folder path to add one.";
}

function RepoInput({ combo, invalid }: { combo: Combo; invalid: boolean }) {
  const highlighted = combo.open && combo.rows.length > 0;
  return (
    <input
      id={`${combo.listId}-input`}
      role="combobox"
      aria-expanded={combo.open}
      aria-controls={combo.listId}
      aria-autocomplete="list"
      aria-activedescendant={highlighted ? optionId(combo, combo.active) : undefined}
      aria-invalid={invalid}
      autoComplete="off"
      spellCheck={false}
      className={inputClass}
      placeholder="Search by name or path, or type a folder"
      value={combo.value}
      onChange={combo.onType}
      onClick={combo.onOpen}
      onBlur={combo.onLeave}
      onKeyDown={combo.onKeyDown}
    />
  );
}

type PickerProps = {
  repos: readonly RepoInfo[];
  form: DraftForm;
  onAdd: (path: string) => Promise<string | undefined>;
  onDiscover: () => Promise<ReposDiscoverResult | undefined>;
};

/**
 * Repository choice: a text field that filters, as you type, the repositories the app knows and
 * the ones found on the machine, each with its name and full path. A typed folder path can be added.
 */
export function RepoPicker({ repos, form, onAdd, onDiscover }: PickerProps) {
  const found = useDiscovery(onDiscover);
  const combo = useRepoCombobox({ options: optionsOf(repos, found.repos), form, onAdd });
  const error = form.shown.repo;
  return (
    <div className="flex flex-col gap-1">
      <div className="relative flex flex-col gap-1">
        <label htmlFor={`${combo.listId}-input`} className="text-xs font-medium">
          Repository
        </label>
        <RepoInput combo={combo} invalid={error !== undefined} />
        {combo.open && <RepoList combo={combo} searching={found.loading} />}
      </div>
      <span role="status" className="text-[11px] text-muted">
        {hintOf(found)}
      </span>
      {error && (
        <span role="alert" className="text-[11px] text-fail">
          {error}
        </span>
      )}
    </div>
  );
}
