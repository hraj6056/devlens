"use client";

import { ArrowDown, ArrowUp, Gauge, Minus } from "lucide-react";
import { EmptyState } from "@/src/components/dashboard/empty-state";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { StatusPill } from "@/src/components/dashboard/status-pill";
import type { MetricPoint } from "@/src/features/history/metrics-log";
import { RunHistoryPanel } from "@/src/features/history-sync/components/run-history-panel";
import { useKeysStore } from "@/src/features/settings/store";
import { useDashboardMetrics } from "../use-dashboard-metrics";

type Vital = { label: string; value: string; status: "Good" | "Needs work" | "Poor" };

/** Core Web Vitals from the latest run, scored against Google's thresholds. */
function vitalsOf(p: MetricPoint): Vital[] {
  const out: Vital[] = [];
  if (p.lcpMs != null) {
    out.push({
      label: "LCP",
      value: `${(p.lcpMs / 1000).toFixed(1)}s`,
      status: p.lcpMs <= 2500 ? "Good" : p.lcpMs <= 4000 ? "Needs work" : "Poor",
    });
  }
  if (p.inpMs != null) {
    out.push({
      label: "INP",
      value: `${Math.round(p.inpMs)}ms`,
      status: p.inpMs <= 200 ? "Good" : p.inpMs <= 500 ? "Needs work" : "Poor",
    });
  }
  if (p.cls != null) {
    out.push({
      label: "CLS",
      value: p.cls.toFixed(2),
      status: p.cls <= 0.1 ? "Good" : p.cls <= 0.25 ? "Needs work" : "Poor",
    });
  }
  return out;
}

const TONE: Record<Vital["status"], "good" | "warn"> = { Good: "good", "Needs work": "warn", Poor: "warn" };
const SCORE_COLOR = (v: number) => (v >= 90 ? "text-good" : v >= 50 ? "text-amber-500" : "text-bad");

/** Pulse landing: macro health wall — no charts, logs, or raw telemetry. */
export function PulseDashboard() {
  const m = useDashboardMetrics();
  const hasPipeline = useKeysStore((s) => s.githubToken.trim().length > 0);

  if (m.totalAudits === 0) {
    return (
      <div className="panel">
        <EmptyState
          icon={Gauge}
          title="No checks yet"
          description="Run a quick page-health check to see scores, Core Web Vitals, and trends here."
          action={{ label: "Run a check", href: "/audit" }}
        />
      </div>
    );
  }

  const latest = m.latest;
  const vitals = latest ? vitalsOf(latest) : [];
  const delta = m.perfDelta;

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6">
      <SectionPanel title="Performance baseline" eyebrow="Pulse · production health">
        <div className="flex flex-wrap items-center gap-6">
          <div className="min-w-0">
            <p className="text-faint text-[10px] font-semibold tracking-wider uppercase">
              Latest performance
            </p>
            <p
              className={`font-mono text-5xl font-bold tabular-nums ${latest ? SCORE_COLOR(latest.performance) : "text-ink"}`}
            >
              {latest ? latest.performance : "—"}
            </p>
            {latest ? (
              <p className="text-muted mt-1 truncate text-xs">
                {latest.url} · {latest.strategy}
              </p>
            ) : null}
          </div>
          <div className="space-y-1.5">
            {delta == null ? (
              <StatusPill tone="neutral">
                <Minus className="size-3" /> first run
              </StatusPill>
            ) : delta >= 0 ? (
              <StatusPill tone="good">
                <ArrowUp className="size-3" /> +{delta} vs previous
              </StatusPill>
            ) : (
              <StatusPill tone="warn">
                <ArrowDown className="size-3" /> {delta} vs previous
              </StatusPill>
            )}
            <p className="text-faint font-mono text-xs">
              {m.totalAudits} checks · {m.trackedUrls.length} URL{m.trackedUrls.length === 1 ? "" : "s"}{" "}
              tracked
            </p>
          </div>
        </div>
      </SectionPanel>

      <SectionPanel title="Continuous monitoring" eyebrow="CI automation">
        <div className="flex flex-wrap items-center gap-3">
          <StatusPill tone={hasPipeline ? "good" : "neutral"}>
            {hasPipeline ? "GitHub key added" : "Not configured"}
          </StatusPill>
          <p className="text-muted text-xs">
            {hasPipeline
              ? "Automated checks can run in your repo and feed these trends."
              : "An engineer can set up automated checks from the GitHub Pipeline."}
          </p>
        </div>
      </SectionPanel>

      <RunHistoryPanel />

      {vitals.length > 0 ? (
        <SectionPanel title="Core Web Vitals" eyebrow="What real visitors feel · latest run">
          <div className="grid min-w-0 gap-3 sm:grid-cols-3">
            {vitals.map((v) => (
              <div key={v.label} className="tile p-4">
                <p className="text-faint text-[10px] font-semibold tracking-wider uppercase">{v.label}</p>
                <div className="mt-2 flex items-baseline justify-between gap-2">
                  <span className="text-ink font-mono text-2xl font-semibold tabular-nums">{v.value}</span>
                  <StatusPill tone={TONE[v.status]}>{v.status}</StatusPill>
                </div>
              </div>
            ))}
          </div>
        </SectionPanel>
      ) : null}
    </div>
  );
}
