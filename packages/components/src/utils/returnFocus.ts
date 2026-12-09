import { useCallback, useState } from 'react';

const OVERLAY_SELECTOR = '[role="menu"], [role="dialog"], [role="listbox"]';

function getOverlayOwner(element: HTMLElement): HTMLElement | null {
  const overlay = element.closest<HTMLElement>(OVERLAY_SELECTOR);
  if (!overlay?.id) return null;
  return document.querySelector<HTMLElement>(
    `[aria-controls~="${CSS.escape(overlay.id)}"]`
  );
}

/**
 * The element that had focus, followed by the controls that opened each menu,
 * popover, or listbox it sits in. An item inside a menu unmounts when the menu
 * closes, so focus falls back to the menu's trigger.
 */
function getReturnFocusTargets(element: Element | null): HTMLElement[] {
  const targets: HTMLElement[] = [];
  let current = element instanceof HTMLElement ? element : null;
  while (current && current !== document.body && !targets.includes(current)) {
    targets.push(current);
    current = getOverlayOwner(current);
  }
  return targets;
}

/** Moves focus to the first target still in the document, unless something already holds focus. */
function restoreFocus(targets: HTMLElement[]): boolean {
  const active = document.activeElement;
  if (active && active !== document.body) return false;
  const target = targets.find(
    (element) => element.isConnected && !element.matches(':disabled')
  );
  if (!target) return false;
  target.focus({ preventScroll: true });
  return true;
}

/**
 * Returns focus to whatever opened a controlled overlay that has no Radix
 * trigger. Records the focused element when `open` becomes true and returns an
 * `onCloseAutoFocus` handler that restores it, so callers do not need a ref to
 * the opener. Run a caller's own handler first: once it calls
 * `preventDefault()`, this handler leaves focus alone.
 */
export function useReturnFocus(open: boolean): (event: Event) => void {
  const [wasOpen, setWasOpen] = useState(false);
  const [targets, setTargets] = useState<HTMLElement[]>([]);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open && typeof document !== 'undefined') {
      setTargets(getReturnFocusTargets(document.activeElement));
    }
  }

  return useCallback(
    (event: Event) => {
      if (event.defaultPrevented) return;
      if (restoreFocus(targets)) event.preventDefault();
    },
    [targets]
  );
}
