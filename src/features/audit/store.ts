import { create } from "zustand";
import type { AuditReport, AuditStrategy } from "./types";

/** A pending request to run an audit, raised from outside the audit form (e.g. history re-run). */
type AuditRequest = {
  url: string;
  strategy: AuditStrategy;
  nonce: number;
};

type AuditStore = {
  /** The currently displayed audit report, shared across dashboard islands. */
  report: AuditReport | null;
  setReport: (report: AuditReport) => void;
  /** Set by re-run actions; the audit form watches `request.nonce` and runs it. */
  request: AuditRequest | null;
  requestAudit: (url: string, strategy: AuditStrategy) => void;
};

export const useAuditStore = create<AuditStore>((set, get) => ({
  report: null,
  setReport: (report) => set({ report }),
  request: null,
  requestAudit: (url, strategy) =>
    set({ request: { url, strategy, nonce: (get().request?.nonce ?? 0) + 1 } }),
}));
