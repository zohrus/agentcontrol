import { useEffect, useRef } from "react";

/**
 * While the list is open, Escape closes only the list and not the dialog around it. The listener
 * sits on the window in the capture phase, which runs before the dialog's own Escape handling.
 */
export function useEscapeClosesList(list: { open: boolean; close: () => void }): void {
  const latest = useRef(list);
  latest.current = list;
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== "Escape" || !latest.current.open) return;
      event.stopPropagation();
      latest.current.close();
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
    };
  }, []);
}
