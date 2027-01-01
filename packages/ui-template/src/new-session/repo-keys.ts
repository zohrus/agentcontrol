import type { KeyboardEvent } from "react";
import type { Row } from "./repo-options.ts";

export type ListState = {
  open: boolean;
  rows: readonly Row[];
  active: number;
  setOpen: (open: boolean) => void;
  setActive: (update: (index: number) => number) => void;
  choose: (row: Row) => void;
};

type Handler = (event: KeyboardEvent, list: ListState) => void;

const pressesArrow =
  (step: number): Handler =>
  (event, list) => {
    event.preventDefault();
    if (!list.open) list.setOpen(true);
    else list.setActive((index) => Math.max(0, Math.min(index + step, list.rows.length - 1)));
  };

/** Enter picks the highlighted row while the list is open; with nothing to pick it does not submit. */
const pressesEnter: Handler = (event, list) => {
  if (!list.open) return;
  event.preventDefault();
  const row = list.rows[list.active];
  if (row) list.choose(row);
};

const handlers: Record<string, Handler> = {
  ArrowDown: pressesArrow(1),
  ArrowUp: pressesArrow(-1),
  Enter: pressesEnter,
};

/** One small handler per key the list reacts to. */
export function onListKey(event: KeyboardEvent, list: ListState): void {
  handlers[event.key]?.(event, list);
}
