"use client";

import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { KeysRequired } from "@/src/components/dashboard/keys-required";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { StatusPill } from "@/src/components/dashboard/status-pill";
import { findReport, useAuditStore } from "@/src/features/audit/store";
import { useHistoryStore } from "@/src/features/history/store";
import { useKeysStore } from "@/src/features/settings/store";
import { useAnalysis } from "../hooks/use-analysis";
import type { Severity } from "../types";

function severityTone(severity: Severity) {
  return severity === "High" ? "warn" : severity === "Low" ? "good" : "neutral";
}

function formatWhen(iso?: string): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function AiAnalysisPanel() {
  const url = useAuditStore((state) => state.url);
  const strategy = useAuditStore((state) => state.strategy);
  const entries = useHistoryStore((state) => state.entries);
  const hasGemini = useKeysStore((state) => state.geminiKey.trim().length > 0);

  // Analysis follows the current target's report — not stale data.
  const report = useMemo(() => findReport(entries, url, strategy), [entries, url, strategy]);
  const analysis = useAnalysis(report);
  const result = analysis.data;

  return (
    <SectionPanel title="AI Analysis" eyebrow="Gemini orchestration">
      {!report ? (
        <p className="text-muted text-sm leading-6">Run an audit first, then generate an AI analysis here.</p>
      ) : !hasGemini ? (
        <KeysRequired engine="Gemini" compact />
      ) : analysis.isFetching ? (
        <div className="space-y-3" aria-hidden>
          <div className="bg-fill h-4 w-3/4 animate-pulse rounded" />
          <div className="bg-fill h-4 w-full animate-pulse rounded" />
          <div className="bg-fill h-20 w-full animate-pulse rounded" />
        </div>
      ) : analysis.isError ? (
        <div className="space-y-3">
          <p className="text-bad text-sm font-medium">
            {analysis.error instanceof Error ? analysis.error.message : "Analysis failed"}
          </p>
          <Button onClick={() => analysis.generate()} variant="outline" size="sm">
            Retry
          </Button>
        </div>
      ) : result ? (
        <div className="text-muted space-y-5 text-sm leading-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill tone={result.source === "live" ? "good" : "neutral"}>
                {result.source === "live" ? "Gemini" : "Stub analysis"}
              </StatusPill>
              {formatWhen(analysis.generatedAt) ? (
                <span className="text-faint text-xs">cached · {formatWhen(analysis.generatedAt)}</span>
              ) : null}
            </div>
            <Button onClick={() => analysis.regenerate()} variant="outline" size="sm">
              Regenerate
            </Button>
          </div>

          <p className="text-ink">{result.summary}</p>

          {result.topProblems.length > 0 && (
            <div>
              <h3 className="text-faint text-xs font-semibold uppercase">Top problems</h3>
              <ul className="mt-2 space-y-2">
                {result.topProblems.map((problem) => (
                  <li key={problem.title} className="border-line rounded-md border p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-ink min-w-0 font-semibold">{problem.title}</p>
                      <StatusPill tone={severityTone(problem.severity)}>{problem.severity}</StatusPill>
                    </div>
                    <p className="mt-1">{problem.detail}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {result.rootCauses.length > 0 && (
            <div>
              <h3 className="text-faint text-xs font-semibold uppercase">Root causes</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {result.rootCauses.map((cause) => (
                  <li key={cause}>{cause}</li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <h3 className="text-faint text-xs font-semibold uppercase">Business impact</h3>
            <p className="mt-2">{result.businessImpact}</p>
          </div>

          {result.codeExamples.length > 0 && (
            <div>
              <h3 className="text-faint text-xs font-semibold uppercase">Code examples</h3>
              <div className="mt-2 space-y-3">
                {result.codeExamples.map((example) => (
                  <div key={example.title} className="min-w-0">
                    <p className="text-ink font-medium">{example.title}</p>
                    <pre className="mt-1 min-w-0 overflow-x-auto rounded-md bg-[var(--code-bg)] p-3 font-mono text-xs leading-6 text-[var(--code-fg)]">
                      <code>{example.code}</code>
                    </pre>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <h3 className="text-faint text-xs font-semibold uppercase">Estimated improvements</h3>
            <p className="mt-2">{result.estimatedImprovements}</p>
          </div>

          {result.priorityMatrix.length > 0 && (
            <div>
              <h3 className="text-faint text-xs font-semibold uppercase">Priority matrix</h3>
              <div className="mt-2 space-y-2">
                {result.priorityMatrix.map((item) => (
                  <div
                    key={item.action}
                    className="border-line flex flex-wrap items-center justify-between gap-2 rounded-md border p-3"
                  >
                    <p className="text-ink min-w-0 font-medium break-words">{item.action}</p>
                    <div className="flex shrink-0 items-center gap-2">
                      <StatusPill tone={severityTone(item.impact)}>Impact: {item.impact}</StatusPill>
                      <StatusPill tone={severityTone(item.effort)}>Effort: {item.effort}</StatusPill>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-muted text-sm leading-6">
            Generate an AI breakdown of this report — summary, root causes, and code-level fixes.
          </p>
          <Button onClick={() => analysis.generate()}>Generate AI analysis</Button>
        </div>
      )}
    </SectionPanel>
  );
}
