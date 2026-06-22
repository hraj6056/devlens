"use client";

import { useEffect } from "react";
import { ArrowRight, Gauge } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { KeysRequired } from "@/src/components/dashboard/keys-required";
import { MetricRing } from "@/src/components/dashboard/metric-ring";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { StatusPill } from "@/src/components/dashboard/status-pill";
import { useAudit } from "@/src/features/audit/hooks/use-audit";
import { auditReportToMarkdown } from "@/src/features/audit/markdown";
import { useAuditStore } from "@/src/features/audit/store";
import { useArchiveReport } from "@/src/features/history/archive";
import { useHistoryStore } from "@/src/features/history/store";
import { useMetricsLog } from "@/src/features/history/metrics-log";
import { useKeysStore } from "@/src/features/settings/store";
import { usePersonaStore } from "@/src/features/settings/persona-store";
import type { AuditReport, CoreVital } from "@/src/features/audit/types";

const VITAL_TONE: Record<CoreVital["status"], "good" | "warn" | "neutral"> = {
  Good: "good",
  "Needs work": "warn",
  Poor: "warn",
};

/** One plain-language line — no jargon, for non-engineers. */
function plainSummary(report: AuditReport): string {
  const perf = report.scores.find((s) => s.key === "performance")?.value ?? 0;
  const tier = perf >= 90 ? "fast" : perf >= 50 ? "average" : "slow";
  const good = report.vitals.filter((v) => v.status === "Good").length;
  return `Performance scores ${perf}/100 — ${tier} on ${report.strategy}. ${good} of ${report.vitals.length} Core Web Vitals are healthy.`;
}

/** Pulse surface for /audit: rings + vitals + a plain summary. No tables, AST, or heap. */
export function PulseView() {
  const hasKey = useKeysStore((s) => s.pagespeedKey.trim().length > 0);
  const audit = useAudit();
  const report = audit.data;
  const url = useAuditStore((s) => s.url);
  const setUrl = useAuditStore((s) => s.setUrl);
  const requestRun = useAuditStore((s) => s.requestRun);
  const setPersona = usePersonaStore((s) => s.setPersona);
  const addToHistory = useHistoryStore((s) => s.add);
  const recordMetric = useMetricsLog((s) => s.record);

  // Persist operator checks like the engineer workspace does, so the operator's own
  // runs feed their dashboard trends + history (same stores, same origin).
  useEffect(() => {
    if (audit.data) {
      addToHistory(audit.data);
      recordMetric(audit.data);
    }
  }, [audit.data, addToHistory, recordMetric]);

  useArchiveReport(
    report
      ? {
          id: `audit:${report.url}@${report.strategy}`,
          kind: "audit",
          title: report.url,
          subtitle: `${report.strategy} · perf ${report.scores.find((s) => s.key === "performance")?.value ?? 0}`,
          markdown: auditReportToMarkdown(report),
          meta: { url: report.url, strategy: report.strategy },
        }
      : null,
  );

  if (!hasKey) {
    return (
      <div className="min-w-0">
        <KeysRequired engine="PageSpeed" />
      </div>
    );
  }

  function run() {
    if (url.trim().length < 3) return;
    audit.mutate({ url: url.trim(), strategy: "mobile" });
  }

  function openInStudio() {
    if (!report) return;
    // Same store + origin: hand the URL to the engineer workspace and morph in place.
    requestRun(report.url, report.strategy);
    setPersona("studio");
  }

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6">
      <SectionPanel title="Page health" eyebrow="Pulse · plain-language speed check">
        <div className="space-y-4">
          <p className="text-muted text-sm leading-6">
            Enter a URL for a quick performance read — scores, Core Web Vitals, and a plain summary. No setup,
            no jargon.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              id="audit-url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && run()}
              placeholder="https://example.com"
              className="h-10"
              inputMode="url"
            />
            <Button
              onClick={run}
              disabled={audit.isPending || url.trim().length < 3}
              className="h-10 shrink-0"
            >
              <Gauge className="size-4" />
              {audit.isPending ? "Checking…" : "Check"}
            </Button>
          </div>
          {audit.isError ? (
            <div className="border-bad/30 bg-bad/10 text-bad rounded-lg border p-3 text-sm font-medium">
              {audit.error instanceof Error ? audit.error.message : "Check failed"}
            </div>
          ) : null}
        </div>
      </SectionPanel>

      {report ? (
        <>
          <SectionPanel title="Scores" eyebrow={`${report.url} · ${report.strategy}`}>
            <div className="space-y-4">
              <p className="text-ink text-sm leading-6">{plainSummary(report)}</p>
              <div className="grid min-w-0 gap-3 sm:grid-cols-2">
                {report.scores.map((score) => (
                  <MetricRing key={score.key} score={score} />
                ))}
              </div>
            </div>
          </SectionPanel>

          <SectionPanel title="Core Web Vitals" eyebrow="What real visitors feel">
            <div className="grid min-w-0 gap-3 sm:grid-cols-3">
              {report.vitals.map((v) => (
                <div key={v.label} className="tile p-3">
                  <p className="text-faint text-[10px] font-semibold tracking-wider uppercase">{v.label}</p>
                  <p className="text-ink mt-1 font-mono text-lg font-semibold tabular-nums">{v.value}</p>
                  <StatusPill tone={VITAL_TONE[v.status]}>{v.status}</StatusPill>
                </div>
              ))}
            </div>
          </SectionPanel>

          <div className="border-line bg-fill/40 flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4">
            <div className="min-w-0">
              <p className="text-ink text-sm font-medium">Need the deep dive?</p>
              <p className="text-muted text-xs">
                Render-blocking, unused JS, AST lints, runtime tracing — switch to Studio.
              </p>
            </div>
            <Button variant="outline" onClick={openInStudio} className="shrink-0">
              Open in Studio <ArrowRight className="size-4" />
            </Button>
          </div>
        </>
      ) : null}
    </div>
  );
}
