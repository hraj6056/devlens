"use client";

import { useEffect } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { adaptiveStorage } from "@/src/lib/adaptive-storage";

export type ReportKind =
  | "audit"
  | "ai-analysis"
  | "architecture"
  | "system-design"
  | "code-review"
  | "bundle"
  | "memory"
  | "runtime"
  | "deps"
  | "security"
  | "css";

export type ArchiveEntry = {
  /** Stable dedupe key (kind + subject); regenerating the same subject updates in place. */
  id: string;
  kind: ReportKind;
  title: string;
  subtitle?: string;
  createdAt: string;
  /** The agent-usable Markdown export — the universal, viewable form of any report. */
  markdown: string;
  /** Kind-specific extras, e.g. audit { url, strategy } for View/Re-run. */
  meta?: Record<string, string>;
};

const MAX_ENTRIES = 100;

type ArchiveStore = {
  entries: ArchiveEntry[];
  /** Upsert by id (latest wins), newest first, capped. */
  save: (entry: Omit<ArchiveEntry, "createdAt">) => void;
  remove: (id: string) => void;
  clearKind: (kind: ReportKind) => void;
  clear: () => void;
};

/** Local archive of every generated report (all feature types), persisted adaptively. */
export const useReportArchive = create<ArchiveStore>()(
  persist(
    (set) => ({
      entries: [],
      save: (entry) =>
        set((state) => {
          const next: ArchiveEntry = { ...entry, createdAt: new Date().toISOString() };
          const deduped = state.entries.filter((e) => e.id !== entry.id);
          return { entries: [next, ...deduped].slice(0, MAX_ENTRIES) };
        }),
      remove: (id) => set((state) => ({ entries: state.entries.filter((e) => e.id !== id) })),
      clearKind: (kind) => set((state) => ({ entries: state.entries.filter((e) => e.kind !== kind) })),
      clear: () => set({ entries: [] }),
    }),
    {
      name: "devlens-report-archive",
      // Small archive in localStorage; many full Markdown reports overflow to OPFS/IndexedDB.
      storage: createJSONStorage(() => adaptiveStorage),
    },
  ),
);

/**
 * Auto-save a report to the local archive when it's present. Pass null while there's
 * no report. Re-saves only when the id or content actually changes (cheap signature),
 * so re-renders don't thrash storage.
 */
export function useArchiveReport(entry: Omit<ArchiveEntry, "createdAt"> | null) {
  const save = useReportArchive((s) => s.save);
  const signature = entry ? `${entry.id}|${entry.markdown.length}|${entry.markdown.slice(0, 64)}` : null;
  useEffect(() => {
    if (entry) save(entry);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);
}
