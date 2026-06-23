"use client";

import { useSyncExternalStore } from "react";

/**
 * True only after client hydration; false on the server and on the first client
 * render. Use to gate UI derived from persisted (localStorage) stores so the first
 * client render matches the server HTML — otherwise the persisted value diverges
 * from the server's default and React throws a hydration mismatch (#418/#425).
 * No setState/effect, so no extra render churn or lint nag.
 */
const subscribe = () => () => {};
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true, // client: hydrated
    () => false, // server / first paint
  );
}
