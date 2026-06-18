import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { adaptiveStorage } from "./adaptive-storage";

type UsageStore = {
  /** Cumulative Gemini tokens consumed (from API usageMetadata) and call count. */
  tokens: number;
  calls: number;
  /** Optional self-set token budget; 0 = no budget. Google doesn't expose remaining quota. */
  budget: number;
  add: (tokens: number) => void;
  setBudget: (budget: number) => void;
  reset: () => void;
};

export const useUsageStore = create<UsageStore>()(
  persist(
    (set) => ({
      tokens: 0,
      calls: 0,
      budget: 0,
      add: (tokens) => set((s) => ({ tokens: s.tokens + (tokens || 0), calls: s.calls + 1 })),
      setBudget: (budget) => set({ budget: Math.max(0, Math.floor(budget) || 0) }),
      reset: () => set({ tokens: 0, calls: 0 }),
    }),
    { name: "perflens-usage", storage: createJSONStorage(() => adaptiveStorage) },
  ),
);
