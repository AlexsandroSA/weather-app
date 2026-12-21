import { useCallback, useState } from "react";

export const EFFECTS_STORAGE_KEY = "weather-app:effects";

function readStored(): boolean {
  try {
    return localStorage.getItem(EFFECTS_STORAGE_KEY) !== "off";
  } catch {
    return true; // storage unavailable (e.g. privacy mode): default to on
  }
}

/**
 * The user's "weather effects" choice (WCAG 2.2.2: moving content that
 * starts automatically must be pausable). Persisted in localStorage.
 */
export function useEffectsPreference(): [enabled: boolean, toggle: () => void] {
  const [enabled, setEnabled] = useState(readStored);

  const toggle = useCallback(() => {
    setEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(EFFECTS_STORAGE_KEY, next ? "on" : "off");
      } catch {
        // ignore: the choice still applies for this visit
      }
      return next;
    });
  }, []);

  return [enabled, toggle];
}
