import { type KeyboardEvent, useRef } from "react";
import { onListKey } from "./repo-keys.ts";
import { isAddFolder, type RepoOption, type Row, rowsFor } from "./repo-options.ts";
import type { DraftForm } from "./use-draft.ts";
import { useEscapeClosesList } from "./use-escape-closes-list.ts";
import { useListState } from "./use-list-state.ts";

type Add = (path: string) => Promise<string | undefined>;

/** The path to select for a row: a repo found on the machine, or a typed folder, is added first. */
async function pathFor(row: Row, onAdd: Add): Promise<string | undefined> {
  if (isAddFolder(row)) return onAdd(row.addFolder);
  return row.discovered ? onAdd(row.path) : row.path;
}

/** Picks a row: selects its repository in the form (adding it first when needed) and closes the list. */
function useChoose(call: { form: DraftForm; onAdd: Add; close: () => void }) {
  const { form, onAdd, close } = call;
  const picking = useRef(false);
  return (row: Row) => {
    // A second pick while the first repository is still being added would race it.
    if (picking.current) return;
    picking.current = true;
    void pathFor(row, onAdd)
      .then((path) => {
        if (path === undefined) return;
        form.update({ repoPath: path, branch: undefined });
        close();
      })
      .finally(() => {
        picking.current = false;
      });
  };
}

/** State of the repository combobox: what is typed, whether the list is open, the highlighted row. */
export function useRepoCombobox(input: {
  options: readonly RepoOption[];
  form: DraftForm;
  onAdd: Add;
}) {
  const { options, form, onAdd } = input;
  const state = useListState();
  const { typed, open, active, close } = state;
  const rows = open ? rowsFor(options, typed ?? "") : [];
  useEscapeClosesList({ open, close });
  const choose = useChoose({ form, onAdd, close });
  const list = { open, rows, active, setOpen: state.setOpen, setActive: state.setActive, choose };
  return {
    ...list,
    listId: state.listId,
    query: typed ?? "",
    value: typed ?? form.draft.repoPath,
    onType: state.onType,
    onOpen: () => {
      state.setOpen(true);
    },
    onLeave: () => {
      close();
      form.touch("repo");
    },
    onKeyDown: (event: KeyboardEvent) => {
      onListKey(event, list);
    },
  };
}
