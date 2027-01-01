import { type ChangeEvent, useId, useState } from "react";

/** What the user typed (undefined until they type), whether the list is open, and the highlighted row. */
export function useListState() {
  const [typed, setTyped] = useState<string | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  return {
    typed,
    open,
    active,
    listId: useId(),
    setOpen,
    setActive,
    /** Closes the list and forgets what was typed, so the field shows the chosen repository again. */
    close: () => {
      setOpen(false);
      setTyped(undefined);
      setActive(0);
    },
    onType: (event: ChangeEvent<HTMLInputElement>) => {
      setTyped(event.target.value);
      setOpen(true);
      setActive(0);
    },
  };
}
