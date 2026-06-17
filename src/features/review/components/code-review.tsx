"use client";

import { useState } from "react";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { StatusPill } from "@/src/components/dashboard/status-pill";
import { useReview } from "../hooks/use-review";
import type { ReviewSeverity } from "../types";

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
  if (score >= 90) return "#059669";
  if (score >= 70) return "#0f766e";
  if (score >= 50) return "#b45309";
  return "#be123c";
}

export function CodeReview() {
  const [code, setCode] = useState("");
  const review = useReview();
  const { mutate } = review;
  const result = review.data;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = code.trim();
    if (value.length >= 20) mutate(value);
  }

  return (
    <div className="mx-auto w-full max-w-4xl min-w-0 space-y-4 sm:space-y-6">
      <SectionPanel title="React Code Review" eyebrow="Paste component → review">
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-sm font-medium text-slate-700" htmlFor="review-code">
              Paste a React component
            </label>
            <button
              type="button"
              onClick={() => setCode(SAMPLE)}
              className="rounded-full border border-slate-300 px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Load sample
            </button>
          </div>
          <textarea
            id="review-code"
            value={code}
            onChange={(event) => setCode(event.target.value)}
            rows={12}
            spellCheck={false}
            placeholder="Paste your component here…"
            className="w-full min-w-0 rounded-md border border-slate-300 p-3 font-mono text-xs leading-6 ring-teal-600 outline-none focus:ring-2"
          />
          <button
            type="submit"
            disabled={review.isPending || code.trim().length < 20}
            className="h-10 rounded-md bg-teal-700 px-4 text-sm font-semibold text-white shadow-sm hover:bg-teal-800 disabled:opacity-60"
          >
            {review.isPending ? "Reviewing…" : "Review component"}
          </button>
        </form>
      </SectionPanel>

      {review.isError ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">
          {review.error instanceof Error ? review.error.message : "Review failed"}
        </div>
      ) : null}

      {result ? (
        <div className="space-y-4 sm:space-y-6">
          <SectionPanel title="Score" eyebrow={result.source === "live" ? "Gemini" : "Stub review"}>
            <div className="flex items-center gap-4">
              <div
                className="grid size-20 shrink-0 place-items-center rounded-full"
                style={{
                  background: `conic-gradient(${scoreColor(result.score)} ${result.score * 3.6}deg, #e2e8f0 0deg)`,
                }}
                aria-label={`Score ${result.score}`}
              >
                <div className="grid size-14 place-items-center rounded-full bg-white text-lg font-semibold text-slate-950">
                  {result.score}
                </div>
              </div>
              <p className="min-w-0 text-sm leading-6 text-slate-600">{result.summary}</p>
            </div>
          </SectionPanel>

          <SectionPanel title="Findings" eyebrow={`${result.findings.length} issues`}>
            {result.findings.length === 0 ? (
              <p className="text-sm text-slate-600">No significant issues. Clean component.</p>
            ) : (
              <ul className="space-y-2">
                {result.findings.map((finding, index) => (
                  <li key={index} className="rounded-md border border-slate-200 p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusPill tone={severityTone(finding.severity)}>{finding.severity}</StatusPill>
                      <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                        {finding.category}
                      </span>
                    </div>
                    <p className="mt-2 text-sm font-medium text-slate-950">{finding.issue}</p>
                    <p className="mt-1 text-sm text-slate-600">{finding.suggestion}</p>
                  </li>
                ))}
              </ul>
            )}
          </SectionPanel>

          <SectionPanel title="Improved Version" eyebrow="Rewrite">
            <pre className="min-w-0 overflow-x-auto rounded-md bg-slate-950 p-4 font-mono text-xs leading-6 text-slate-100">
              <code>{result.improvedCode}</code>
            </pre>
          </SectionPanel>

          <SectionPanel title="Explanation" eyebrow="Why it's better">
            <p className="text-sm leading-6 text-slate-600">{result.explanation}</p>
          </SectionPanel>
        </div>
      ) : null}
    </div>
  );
}
