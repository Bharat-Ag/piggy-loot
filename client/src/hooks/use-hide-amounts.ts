"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "piggy-loot-hide-amounts";
const HIDE_AMOUNTS_CHANGED_EVENT = "piggy-loot-hide-amounts-changed";

function readStoredPreference(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(STORAGE_KEY) === "true";
}

/**
 * Shared "hide amounts" preference (Settings > Preferences), backed by
 * localStorage. Multiple components read this independently (wallet card,
 * jar cards, jar detail), so changing it in one dispatches a custom event
 * the others listen for - a plain `useState` wouldn't be shared across them.
 */
export function useHideAmounts() {
  const [hideAmounts, setHideAmountsState] = useState(false);

  useEffect(() => {
    // Reading localStorage on mount (not in a lazy useState initializer) is
    // deliberate: this component may be server-rendered first (where there's
    // no localStorage), so the initial client render must match that (false)
    // before flipping to the real stored value here, post-hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHideAmountsState(readStoredPreference());

    const onChange = () => setHideAmountsState(readStoredPreference());
    window.addEventListener(HIDE_AMOUNTS_CHANGED_EVENT, onChange);
    return () => window.removeEventListener(HIDE_AMOUNTS_CHANGED_EVENT, onChange);
  }, []);

  const setHideAmounts = (value: boolean) => {
    localStorage.setItem(STORAGE_KEY, String(value));
    window.dispatchEvent(new Event(HIDE_AMOUNTS_CHANGED_EVENT));
  };

  return { hideAmounts, setHideAmounts };
}
