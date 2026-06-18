import { create } from "zustand";
import type { HistoryEntry } from "@/src/features/history/types";
import { auditUrlSchema } from "./schema";
import type { AuditReport, AuditStrategy } from "./types";

const DEFAULT_URL = "https://example.com";

type AuditStore = {
  /** The current target — the shown report is derived from these + saved history. */
  url: string;
  strategy: AuditStrategy;
  setUrl: (url: string) => void;
  setStrategy: (strategy: AuditStrategy) => void;
  /** Bumped to ask the workspace to run an audit (e.g. history "Re-run"). */
  runNonce: number;
  requestRun: (url: string, strategy: AuditStrategy) => void;
};

export const useAuditStore = create<AuditStore>((set, get) => ({
  url: DEFAULT_URL,
  strategy: "mobile",
  setUrl: (url) => set({ url }),
  setStrategy: (strategy) => set({ strategy }),
  runNonce: 0,
  requestRun: (url, strategy) => set({ url, strategy, runNonce: get().runNonce + 1 }),
}));

/**
 * The report to display for a target: the saved history entry matching the
 * current url+strategy, or null. URL is normalized the same way audits store it,
 * so a half-typed/changed URL with no saved run shows nothing.
 */
export function findReport(
  entries: HistoryEntry[],
  url: string,
  strategy: AuditStrategy,
): AuditReport | null {
  const parsed = auditUrlSchema.safeParse(url);
  if (!parsed.success) return null;
  return entries.find((entry) => entry.url === parsed.data && entry.strategy === strategy)?.report ?? null;
}
