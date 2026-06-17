import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AuditReport } from "@/src/features/audit/types";
import type { HistoryEntry } from "./types";

const MAX_ENTRIES = 50;

type HistoryStore = {
  entries: HistoryEntry[];
  /** Save a completed audit. One entry per target (url+strategy); latest wins, newest first. */
  add: (report: AuditReport) => void;
  remove: (id: string) => void;
  clear: () => void;
};

function toEntry(report: AuditReport): HistoryEntry {
  return {
    id: `${report.url}@${report.strategy}`,
    url: report.url,
    strategy: report.strategy,
    fetchedAt: report.fetchedAt,
    performance: report.scores.find((s) => s.key === "performance")?.value ?? 0,
    source: report.source,
    report,
  };
}

export const useHistoryStore = create<HistoryStore>()(
  persist(
    (set) => ({
      entries: [],
      add: (report) =>
        set((state) => {
          const entry = toEntry(report);
          const deduped = state.entries.filter((existing) => existing.id !== entry.id);
          return { entries: [entry, ...deduped].slice(0, MAX_ENTRIES) };
        }),
      remove: (id) => set((state) => ({ entries: state.entries.filter((entry) => entry.id !== id) })),
      clear: () => set({ entries: [] }),
    }),
    { name: "perflens-history" },
  ),
);
