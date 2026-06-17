import type { AuditReport } from "@/src/features/audit/types";

/** A persisted audit run. `id` = url@fetchedAt (unique per run). */
export type HistoryEntry = {
  id: string;
  url: string;
  strategy: AuditReport["strategy"];
  fetchedAt: string;
  performance: number;
  source: AuditReport["source"];
  report: AuditReport;
};
