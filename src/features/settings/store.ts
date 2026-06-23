import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useHydrated } from "@/src/lib/use-hydrated";

type KeysStore = {
  /** User-provided Google PageSpeed Insights API key (BYOK). */
  pagespeedKey: string;
  /** User-provided Google Gemini API key (BYOK). */
  geminiKey: string;
  /** User-provided GitHub personal access token (BYOK) for the Pipeline. */
  githubToken: string;
  setKeys: (keys: { pagespeedKey?: string; geminiKey?: string; githubToken?: string }) => void;
  clearKeys: () => void;
};

/**
 * Bring-your-own-key store, persisted to localStorage. Keys live only in the
 * user's browser and are sent directly to the provider (Google, GitHub) — they
 * never pass through our servers. Features prompt the user to add a key when
 * one is absent.
 */
export const useKeysStore = create<KeysStore>()(
  persist(
    (set) => ({
      pagespeedKey: "",
      geminiKey: "",
      githubToken: "",
      setKeys: (keys) => set((state) => ({ ...state, ...keys })),
      clearKeys: () => set({ pagespeedKey: "", geminiKey: "", githubToken: "" }),
    }),
    { name: "perflens-keys" },
  ),
);

/**
 * Hydration-safe boolean key-presence flag for RENDER paths. Keys are persisted in
 * localStorage and absent from server HTML, so the server always renders "no key".
 * Reading the raw store during the first client render diverges (key present → true)
 * and trips React #418, which regenerates the subtree — that's what broke every
 * Select app-wide (the shell's EngineStatus reads keys on every page). Returns false
 * until hydrated, then the real flag. Use in any component whose RENDER depends on a
 * key being present; use the raw store only in event handlers / effects.
 */
export function useKeyFlag(selector: (state: KeysStore) => boolean): boolean {
  const hydrated = useHydrated();
  const value = useKeysStore(selector);
  return hydrated && value;
}
