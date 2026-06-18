import { create } from "zustand";
import { persist } from "zustand/middleware";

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
