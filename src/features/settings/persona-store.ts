import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useHydrated } from "@/src/lib/use-hydrated";

/** Pulse = product/QA (simple, macro health). Engineer = full engineering cockpit. */
export type DevLensPersona = "pulse" | "studio";

type PersonaStore = {
  persona: DevLensPersona;
  /** False until the user explicitly picks — drives the first-run persona picker. */
  chosen: boolean;
  setPersona: (persona: DevLensPersona) => void;
};

/**
 * Global persona — drives how every surface renders (density, nav, which engines).
 * Same origin as the keys store, so personas share keys + report history; toggling
 * morphs the current view in place with no cross-origin friction. Defaults to
 * "studio" so existing behavior is unchanged until a choice is made.
 */
export const usePersonaStore = create<PersonaStore>()(
  persist(
    (set) => ({
      persona: "studio",
      chosen: false,
      setPersona: (persona) => set({ persona, chosen: true }),
    }),
    { name: "devlens-persona" },
  ),
);

/**
 * Hydration-safe persona for RENDER paths. The store value is persisted in
 * localStorage and absent from server HTML (which uses the "studio" default), so
 * reading the raw store during the first client render diverges from the server
 * and trips React #418 — regenerating the tree, which broke every Select (flicker /
 * won't select). Returns "studio" until hydrated, then the real persona. Use this
 * anywhere persona drives what renders; use the raw store only in event handlers.
 */
export function usePersona(): DevLensPersona {
  const hydrated = useHydrated();
  const persona = usePersonaStore((s) => s.persona);
  return hydrated ? persona : "studio";
}
