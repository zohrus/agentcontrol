import { useEffect, useRef } from "react";
import { OptionRow } from "./repo-option-row.tsx";
import { termsOf } from "./repo-options.ts";
import type { useRepoCombobox } from "./use-repo-combobox.ts";

export type Combo = ReturnType<typeof useRepoCombobox>;

export const optionId = (combo: Combo, index: number): string => `${combo.listId}-${String(index)}`;

function emptyText(call: { query: string; searching: boolean }): string {
  if (call.query.trim() !== "") return `No repositories match “${call.query.trim()}”.`;
  return call.searching
    ? "Looking for repositories…"
    : "No repositories found yet. Type a folder path to add one.";
}

function EmptyRow(call: { query: string; searching: boolean }) {
  return <li className="px-2.5 py-2 text-xs text-muted">{emptyText(call)}</li>;
}

function Rows({ combo }: { combo: Combo }) {
  const terms = termsOf(combo.query);
  return combo.rows.map((row, index) => (
    <OptionRow
      key={"addFolder" in row ? "add-folder" : row.path}
      row={row}
      terms={terms}
      id={optionId(combo, index)}
      active={index === combo.active}
      onPick={() => {
        combo.choose(row);
      }}
      onHover={() => {
        combo.setActive(() => index);
      }}
    />
  ));
}

/** The open list under the field: one row per match, the highlighted one kept in view. */
export function RepoList({ combo, searching }: { combo: Combo; searching: boolean }) {
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [combo.active]);
  const empty = combo.rows.length === 0;
  return (
    <ul
      ref={list}
      id={combo.listId}
      role="listbox"
      aria-label="Repositories"
      className="absolute inset-x-0 top-full z-10 mt-1 max-h-64 overflow-y-auto rounded-md border border-line bg-surface shadow-lg"
      onMouseDown={(event) => {
        // Keeps the focus in the text field, so a click on a row does not close the list first.
        event.preventDefault();
      }}
    >
      {empty && <EmptyRow query={combo.query} searching={searching} />}
      <Rows combo={combo} />
    </ul>
  );
}
