"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { adaptiveStorage } from "@/src/lib/adaptive-storage";
import type { AuditReport } from "@/src/features/audit/types";

/** One numeric audit data point — append-only, so the dashboard can plot trends
 *  over time (unlike the history store, which keeps only the latest per target). */
export type MetricPoint = {
  ts: number;
  url: string;
  strategy: "mobile" | "desktop";
  performance: number;
  accessibility: number;
  bestPractices: number;
  seo: number;
  lcpMs?: number;
  cls?: number;
  inpMs?: number;
  fcpMs?: number;
};

const MAX_POINTS = 200;

type MetricsLog = {
  points: MetricPoint[];
  record: (report: AuditReport) => void;
  clear: () => void;
};

const scoreOf = (report: AuditReport, key: string) => report.scores.find((s) => s.key === key)?.value ?? 0;

/** Parse a Core Web Vital display string ("2.4 s", "120 ms", "0.003") to a number (ms / unitless). */
function parseVital(report: AuditReport, label: string): number | undefined {
  const raw = report.vitals.find((v) => v.label === label)?.value;
  if (!raw) return undefined;
  const m = raw.match(/([\d.]+)\s*(s|ms)?/i);
  if (!m) return undefined;
  let n = Number.parseFloat(m[1]);
  if (!Number.isFinite(n)) return undefined;
  if (m[2]?.toLowerCase() === "s") n *= 1000;
  return n;
}

export const useMetricsLog = create<MetricsLog>()(
  persist(
    (set) => ({
      points: [],
      record: (report) =>
        set((state) => {
          const point: MetricPoint = {
            ts: Date.parse(report.fetchedAt) || Date.now(),
            url: report.url,
            strategy: report.strategy,
            performance: scoreOf(report, "performance"),
            accessibility: scoreOf(report, "accessibility"),
            bestPractices: scoreOf(report, "bestPractices"),
            seo: scoreOf(report, "seo"),
            lcpMs: parseVital(report, "LCP"),
            cls: parseVital(report, "CLS"),
            inpMs: parseVital(report, "INP"),
            fcpMs: parseVital(report, "FCP"),
          };
          return { points: [...state.points, point].slice(-MAX_POINTS) };
        }),
      clear: () => set({ points: [] }),
    }),
    { name: "devlens-metrics-log", storage: createJSONStorage(() => adaptiveStorage) },
  ),
);
