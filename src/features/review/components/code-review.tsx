"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { KeysRequired } from "@/src/components/dashboard/keys-required";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { StatusPill } from "@/src/components/dashboard/status-pill";
import { useKeysStore } from "@/src/features/settings/store";
import { ReportExport } from "@/src/lib/report-export";
import { useReview } from "../hooks/use-review";
import { reviewToMarkdown } from "../markdown";
import type { ReviewSeverity } from "../types";
import { DiffView } from "./diff-view";

const SAMPLE = `function UserList({ users }) {
  const [query, setQuery] = useState("");
  useEffect(() => {
    document.title = "Users: " + users.length;
  });
  const filtered = users.filter(u => u.name.includes(query));
  return (
    <div onClick={() => setQuery("")}>
      <input value={query} onChange={e => setQuery(e.target.value)} />
      {filtered.map((u, i) => <div key={i}>{u.name}</div>)}
    </div>
  );
}`;

function severityTone(severity: ReviewSeverity) {
  return severity === "High" ? "warn" : severity === "Low" ? "good" : "neutral";
}

function scoreColor(score: number) {
  if (score >= 90) return "#22c55e";
  if (score >= 70) return "#3b82f6";
  if (score >= 50) return "#f59e0b";
  return "#ef4444";
}

export function CodeReview() {
  const [code, setCode] = useState("");
  const [submitted, setSubmitted] = useState("");
  const hasGemini = useKeysStore((state) => state.geminiKey.trim().length > 0);
  const review = useReview();
  const { mutate } = review;
  const result = review.data;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = code.trim();
    if (value.length >= 20) {
      setSubmitted(value);
      mutate(value);
    }
  }

  if (!hasGemini) {
    return (
      <div className="mx-auto w-full max-w-4xl min-w-0">
        <KeysRequired engine="Gemini" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl min-w-0 space-y-4 sm:space-y-6">
      <SectionPanel title="React Code Review" eyebrow="Paste component → review">
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-ink text-sm font-medium" htmlFor="review-code">
              Paste a React component
            </label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-muted rounded-full"
              onClick={() => setCode(SAMPLE)}
            >
              Load sample
            </Button>
          </div>
          <Textarea
            id="review-code"
            value={code}
            onChange={(event) => setCode(event.target.value)}
            rows={12}
            spellCheck={false}
            placeholder="Paste your component here…"
            className="min-h-72 font-mono text-xs leading-6"
          />
          <Button type="submit" disabled={review.isPending || code.trim().length < 20}>
            {review.isPending ? "Reviewing…" : "Review component"}
          </Button>
        </form>
      </SectionPanel>

      {review.isError ? (
        <div className="border-bad/30 bg-bad/10 text-bad rounded-lg border p-4 text-sm font-medium">
          {review.error instanceof Error ? review.error.message : "Review failed"}
        </div>
      ) : null}

      {result ? (
        <div className="space-y-4 sm:space-y-6">
          <ReportExport markdown={reviewToMarkdown(result, submitted)} filename="devlens-code-review.md" />

          <SectionPanel title="Score" eyebrow={result.source === "live" ? "Gemini" : "Stub review"}>
            <div className="flex items-center gap-4">
              <div
                className="grid size-20 shrink-0 place-items-center rounded-full"
                style={{
                  background: `conic-gradient(${scoreColor(result.score)} ${result.score * 3.6}deg, var(--secondary) 0deg)`,
                }}
                aria-label={`Score ${result.score}`}
              >
                <div className="bg-surface text-ink grid size-14 place-items-center rounded-full text-lg font-semibold">
                  {result.score}
                </div>
              </div>
              <p className="text-muted min-w-0 text-sm leading-6">{result.summary}</p>
            </div>
          </SectionPanel>

          <SectionPanel title="Findings" eyebrow={`${result.findings.length} issues`}>
            {result.findings.length === 0 ? (
              <p className="text-muted text-sm">No significant issues. Clean component.</p>
            ) : (
              <ul className="space-y-2">
                {result.findings.map((finding, index) => (
                  <li key={index} className="border-line rounded-md border p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusPill tone={severityTone(finding.severity)}>{finding.severity}</StatusPill>
                      <span className="text-faint text-xs font-semibold tracking-wide uppercase">
                        {finding.category}
                      </span>
                    </div>
                    <p className="text-ink mt-2 text-sm font-medium">{finding.issue}</p>
                    <p className="text-muted mt-1 text-sm">{finding.suggestion}</p>
                  </li>
                ))}
              </ul>
            )}
          </SectionPanel>

          <SectionPanel title="Improved Version" eyebrow="Original → suggestion">
            <DiffView original={submitted} improved={result.improvedCode} />
          </SectionPanel>

          <SectionPanel title="Explanation" eyebrow="Why it's better">
            <p className="text-muted text-sm leading-6">{result.explanation}</p>
          </SectionPanel>
        </div>
      ) : null}
    </div>
  );
}
