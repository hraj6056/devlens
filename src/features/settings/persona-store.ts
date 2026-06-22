import { create } from "zustand";
import { persist } from "zustand/middleware";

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
