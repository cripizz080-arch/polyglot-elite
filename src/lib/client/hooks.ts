"use client";
import { useSyncExternalStore } from "react";

const never = () => () => {};

/**
 * A value that exists only in the browser (e.g. whether speech synthesis is available).
 * Renders `serverValue` on the server and during hydration, then the real value: no
 * hydration mismatch and no setState inside an effect.
 */
export function useBrowserValue<T>(get: () => T, serverValue: T): T {
  return useSyncExternalStore(never, get, () => serverValue);
}

function subscribeTheme(onChange: () => void) {
  const obs = new MutationObserver(onChange);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => obs.disconnect();
}

/** Current colour theme, as set on <html data-theme> by the inline script in the root layout. */
export function useTheme(): "light" | "dark" | null {
  return useSyncExternalStore(
    subscribeTheme,
    () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light"),
    () => null,
  );
}
