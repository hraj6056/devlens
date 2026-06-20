"use client";

import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { KeysRequired } from "@/src/components/dashboard/keys-required";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { StatusPill } from "@/src/components/dashboard/status-pill";
import { findReport, useAuditStore } from "@/src/features/audit/store";
import { useHistoryStore } from "@/src/features/history/store";
import { useKeysStore } from "@/src/features/settings/store";
import { useArchiveReport } from "@/src/features/history/archive";
import { ReportExport } from "@/src/lib/report-export";
import { useAnalysis } from "../hooks/use-analysis";
import { aiAnalysisToMarkdown } from "../markdown";
import { AiInsightCard } from "./ai-insight-card";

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

  // Auto-save the AI analysis to the local report archive.
  useArchiveReport(
    result
      ? {
          id: `ai-analysis:${url}`,
          kind: "ai-analysis",
          title: url || "AI analysis",
          subtitle: `${result.insights.length} insights`,
          markdown: aiAnalysisToMarkdown(result, url),
        }
      : null,
  );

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

          <ReportExport markdown={aiAnalysisToMarkdown(result, url)} filename="devlens-ai-analysis.md" />

          <p className="text-ink">{result.summary}</p>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="tile p-3.5">
              <p className="text-faint text-[10px] font-semibold tracking-wider uppercase">Business impact</p>
              <p className="mt-1.5">{result.businessImpact}</p>
            </div>
            <div className="tile p-3.5">
              <p className="text-faint text-[10px] font-semibold tracking-wider uppercase">
                Estimated improvements
              </p>
              <p className="text-accent mt-1.5 font-medium">{result.estimatedImprovements}</p>
            </div>
          </div>

          {result.insights.length > 0 && (
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-faint text-xs font-semibold uppercase">Fix-it insights</h3>
                <span className="text-faint font-mono text-xs">{result.insights.length} cards</span>
              </div>
              <div className="mt-3 space-y-3">
                {result.insights.map((insight, index) => (
                  <div
                    key={`${insight.category}:${insight.title}`}
                    className="animate-rise"
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    <AiInsightCard insight={insight} />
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
