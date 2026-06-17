"use client";

import { useEffect, useRef } from "react";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { StatusPill } from "@/src/components/dashboard/status-pill";
import { useAuditStore } from "@/src/features/audit/store";
import { useAnalysis } from "../hooks/use-analysis";
import type { Severity } from "../types";

function severityTone(severity: Severity) {
  return severity === "High" ? "warn" : severity === "Low" ? "good" : "neutral";
}

export function AiAnalysisPanel() {
  const report = useAuditStore((state) => state.report);
  const analysis = useAnalysis();
  const { mutate } = analysis;

  // Re-run analysis whenever a new report (url + timestamp) arrives.
  const lastKey = useRef<string | null>(null);
  useEffect(() => {
    if (!report) return;
    const key = `${report.url}@${report.fetchedAt}`;
    if (lastKey.current === key) return;
    lastKey.current = key;
    mutate(report);
  }, [report, mutate]);

  const result = analysis.data;

  return (
    <SectionPanel title="AI Analysis" eyebrow="Gemini orchestration">
      {!report ? (
        <p className="text-sm leading-6 text-slate-600">Run an audit to generate an AI analysis.</p>
      ) : analysis.isPending ? (
        <div className="space-y-3" aria-hidden>
          <div className="h-4 w-3/4 animate-pulse rounded bg-slate-100" />
          <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
          <div className="h-20 w-full animate-pulse rounded bg-slate-100" />
        </div>
      ) : analysis.isError ? (
        <div className="space-y-3">
          <p className="text-sm font-medium text-rose-700">
            {analysis.error instanceof Error ? analysis.error.message : "Analysis failed"}
          </p>
          <button
            onClick={() => mutate(report)}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Retry
          </button>
        </div>
      ) : result ? (
        <div className="space-y-5 text-sm leading-6 text-slate-600">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill tone={result.source === "live" ? "good" : "neutral"}>
              {result.source === "live" ? "Gemini" : "Stub analysis"}
            </StatusPill>
          </div>

          <p className="text-slate-700">{result.summary}</p>

          {result.topProblems.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-slate-500 uppercase">Top problems</h3>
              <ul className="mt-2 space-y-2">
                {result.topProblems.map((problem) => (
                  <li key={problem.title} className="rounded-md border border-slate-200 p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="min-w-0 font-semibold text-slate-950">{problem.title}</p>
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
              <h3 className="text-xs font-semibold text-slate-500 uppercase">Root causes</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {result.rootCauses.map((cause) => (
                  <li key={cause}>{cause}</li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <h3 className="text-xs font-semibold text-slate-500 uppercase">Business impact</h3>
            <p className="mt-2">{result.businessImpact}</p>
          </div>

          {result.codeExamples.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-slate-500 uppercase">Code examples</h3>
              <div className="mt-2 space-y-3">
                {result.codeExamples.map((example) => (
                  <div key={example.title} className="min-w-0">
                    <p className="font-medium text-slate-700">{example.title}</p>
                    <pre className="mt-1 min-w-0 overflow-x-auto rounded-md bg-slate-950 p-3 font-mono text-xs leading-6 text-slate-100">
                      <code>{example.code}</code>
                    </pre>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <h3 className="text-xs font-semibold text-slate-500 uppercase">Estimated improvements</h3>
            <p className="mt-2">{result.estimatedImprovements}</p>
          </div>

          {result.priorityMatrix.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-slate-500 uppercase">Priority matrix</h3>
              <div className="mt-2 space-y-2">
                {result.priorityMatrix.map((item) => (
                  <div
                    key={item.action}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 p-3"
                  >
                    <p className="min-w-0 font-medium break-words text-slate-700">{item.action}</p>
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
      ) : null}
    </SectionPanel>
  );
}
