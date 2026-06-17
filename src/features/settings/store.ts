import { create } from "zustand";
import { persist } from "zustand/middleware";

type KeysStore = {
  /** User-provided Google PageSpeed Insights API key (BYOK). */
  pagespeedKey: string;
  /** User-provided Google Gemini API key (BYOK). */
  geminiKey: string;
  setKeys: (keys: { pagespeedKey?: string; geminiKey?: string }) => void;
  clearKeys: () => void;
};

/**
 * Bring-your-own-key store, persisted to localStorage. Keys live only in the
 * user's browser and are sent per-request to our API routes (never stored
 * server-side). The app falls back to stub data when a key is absent.
 */
export const useKeysStore = create<KeysStore>()(
  persist(
    (set) => ({
      pagespeedKey: "",
      geminiKey: "",
      setKeys: (keys) => set((state) => ({ ...state, ...keys })),
      clearKeys: () => set({ pagespeedKey: "", geminiKey: "" }),
    }),
    { name: "perflens-keys" },
  ),
);
