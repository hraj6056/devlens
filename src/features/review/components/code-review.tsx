"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { StatusPill } from "@/src/components/dashboard/status-pill";
import { useArchiveReport } from "@/src/features/history/archive";
import { useKeyFlag } from "@/src/features/settings/store";
import { ReportExport } from "@/src/lib/report-export";
import { useReview } from "../hooks/use-review";
import { buildLintContext } from "../lint/lint-client";
import { useOfflineLint } from "../lint/use-offline-lint";
import { reviewToMarkdown } from "../markdown";
import type { ReviewFile, ReviewSeverity } from "../types";
import type { DiffMode } from "./code-diff";
import { LintPanel } from "./lint-panel";

// CodeMirror (@codemirror/*) is heavy — lazy-load the editor + diff panes so CodeMirror
// stays out of the /review entry bundle, loading only when these render.
const editorSkeleton = () => <div className="skeleton h-40 rounded-md" aria-hidden />;
const CodeEditor = dynamic(() => import("./code-editor").then((m) => m.CodeEditor), {
  ssr: false,
  loading: editorSkeleton,
});
const CodeDiff = dynamic(() => import("./code-diff").then((m) => m.CodeDiff), {
  ssr: false,
  loading: editorSkeleton,
});

const SAMPLE: ReviewFile[] = [
  {
    name: "UserList.tsx",
    code: `function UserList({ users }) {
  const [query, setQuery] = useState("");
  useEffect(() => {
    document.title = "Users: " + users.length;
  });
  const filtered = users.filter(u => u.name.includes(query));
  return (
    <div onClick={() => setQuery("")}>
      <input value={query} onChange={e => setQuery(e.target.value)} />
      {filtered.map((u, i) => <UserRow key={i} user={u} />)}
    </div>
  );
}`,
  },
  {
    name: "UserRow.tsx",
    code: `function UserRow({ user }) {
  const style = { padding: 8 };
  return <div style={style}>{user.name}</div>;
}`,
  },
];

function severityTone(severity: ReviewSeverity) {
  return severity === "High" ? "warn" : severity === "Low" ? "good" : "neutral";
}
function scoreColor(score: number) {
  if (score >= 90) return "#22c55e";
  if (score >= 70) return "#3b82f6";
  if (score >= 50) return "#f59e0b";
  return "#ef4444";
}

function blankFile(n: number): ReviewFile {
  return { name: `Component${n}.tsx`, code: "" };
}

export function CodeReview() {
  const hasGemini = useKeyFlag((state) => state.geminiKey.trim().length > 0);
  const review = useReview();
  const { mutate } = review;
  const result = review.data;

  const [files, setFiles] = useState<ReviewFile[]>([{ name: "Component.tsx", code: "" }]);
  const [active, setActive] = useState(0);
  const [submitted, setSubmitted] = useState<ReviewFile[]>([]);
  const [diffMode, setDiffMode] = useState<DiffMode>("inline");
  const [diffFile, setDiffFile] = useState(0);

  useArchiveReport(
    result
      ? {
          id: `code-review:${submitted.map((f) => f.name).join(",") || "files"}`,
          kind: "code-review",
          title: submitted.map((f) => f.name).join(", ") || "Code review",
          subtitle: `score ${result.score} · ${result.findings.length} findings`,
          markdown: reviewToMarkdown(result, submitted),
        }
      : null,
  );

  const totalChars = files.reduce((n, f) => n + f.code.trim().length, 0);
  const canReview = !review.isPending && totalChars >= 20 && hasGemini;

  function patch(idx: number, next: Partial<ReviewFile>) {
    setFiles((fs) => fs.map((f, i) => (i === idx ? { ...f, ...next } : f)));
  }
  function addFile() {
    setFiles((fs) => [...fs, blankFile(fs.length + 1)]);
    setActive(files.length);
  }
  function removeFile(idx: number) {
    setFiles((fs) => fs.filter((_, i) => i !== idx));
    setActive((a) => Math.max(0, a >= idx ? a - 1 : a));
  }
  async function handleReview() {
    const payload = files.filter((f) => f.code.trim().length > 0);
    if (!payload.length) return;
    setSubmitted(payload);
    setDiffFile(0);
    // Prime the prompt with offline findings so Gemini goes deeper than lint-grade nits.
    const lintContext = await buildLintContext(payload);
    mutate({ files: payload, lintContext });
  }

  const activeFile = files[active] ?? files[0];
  const liveLint = useOfflineLint(activeFile?.code ?? "", activeFile?.name ?? "Component.tsx");

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6">
      <SectionPanel title="Files" eyebrow="Paste a feature → multi-file review">
        <div className="space-y-3">
          {/* File tabs */}
          <div className="border-line-soft flex flex-wrap items-center gap-1 border-b pb-2">
            {files.map((f, i) => (
              <div
                key={i}
                className={`group flex items-center gap-1 rounded-md px-1 ${
                  i === active ? "bg-fill" : "hover:bg-fill/60"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActive(i)}
                  className={`px-1.5 py-1 font-mono text-xs ${i === active ? "text-ink" : "text-muted"}`}
                >
                  {f.name || "untitled"}
                </button>
                {files.length > 1 ? (
                  <button
                    type="button"
                    aria-label={`Remove ${f.name}`}
                    onClick={() => removeFile(i)}
                    className="text-faint hover:text-bad opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    <X className="size-3" />
                  </button>
                ) : null}
              </div>
            ))}
            <button
              type="button"
              onClick={addFile}
              className="text-muted hover:text-ink inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium"
            >
              <Plus className="size-3.5" /> Add file
            </button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-muted ml-auto rounded-full"
              onClick={() => {
                setFiles(SAMPLE);
                setActive(0);
              }}
            >
              Load sample
            </Button>
          </div>

          {activeFile ? (
            <div className="space-y-2">
              <Input
                value={activeFile.name}
                onChange={(e) => patch(active, { name: e.target.value })}
                className="h-8 max-w-xs font-mono text-xs"
                aria-label="File name"
              />
              <CodeEditor
                value={activeFile.code}
                onChange={(code) => patch(active, { code })}
                placeholder="Paste this file's React/TypeScript code…"
              />
            </div>
          ) : null}

          {activeFile?.code.trim() ? (
            <LintPanel
              findings={liveLint.findings}
              processing={liveLint.isProcessing}
              error={liveLint.error}
            />
          ) : null}

          {!hasGemini ? (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-400">
              Offline lints run free, no key needed. Add a Gemini key in Settings for AI architectural
              refactoring.
            </div>
          ) : null}

          <Button type="button" onClick={handleReview} disabled={!canReview}>
            {review.isPending
              ? "Reviewing…"
              : `Review ${files.filter((f) => f.code.trim()).length || ""} file(s)`.replace("  ", " ")}
          </Button>
        </div>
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

          {/* Findings beside the diff on desktop; diff sticks while scrolling findings. */}
          <div className="grid min-w-0 gap-4 sm:gap-6 lg:grid-cols-2 lg:items-start">
            <SectionPanel title="Findings" eyebrow={`${result.findings.length} issues`}>
              {result.findings.length === 0 ? (
                <p className="text-muted text-sm">No significant issues. Clean code.</p>
              ) : (
                <ul className="space-y-2">
                  {result.findings.map((finding, index) => (
                    <li key={index} className="border-line rounded-md border p-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusPill tone={severityTone(finding.severity)}>{finding.severity}</StatusPill>
                        <span className="text-faint text-xs font-semibold tracking-wide uppercase">
                          {finding.category}
                        </span>
                        <span className="border-line bg-fill text-muted rounded px-1.5 py-0.5 font-mono text-[10px]">
                          {finding.file}
                        </span>
                      </div>
                      <p className="text-ink mt-2 text-sm font-medium">{finding.issue}</p>
                      <p className="text-muted mt-1 text-sm">{finding.suggestion}</p>
                    </li>
                  ))}
                </ul>
              )}
            </SectionPanel>

            <div className="min-w-0 lg:sticky lg:top-20">
              <SectionPanel title="Improved Code" eyebrow="Original → suggestion">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {/* File tabs for the diff */}
                    <div className="flex flex-wrap gap-1">
                      {result.files.map((f, i) => (
                        <button
                          key={f.name}
                          type="button"
                          onClick={() => setDiffFile(i)}
                          className={`rounded-md px-2 py-1 font-mono text-xs ${
                            i === diffFile ? "bg-fill text-ink" : "text-muted hover:bg-fill/60"
                          }`}
                        >
                          {f.name}
                        </button>
                      ))}
                    </div>
                    {/* Inline / split toggle */}
                    <div className="border-line flex overflow-hidden rounded-md border">
                      {(["inline", "split"] as DiffMode[]).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setDiffMode(m)}
                          className={`px-2.5 py-1 font-mono text-[11px] capitalize ${
                            diffMode === m ? "bg-fill text-ink" : "text-muted hover:text-ink"
                          }`}
                        >
                          {m === "split" ? "Side-by-side" : "Inline"}
                        </button>
                      ))}
                    </div>
                  </div>

                  {(() => {
                    const improved = result.files[diffFile];
                    if (!improved) return null;
                    const original = submitted.find((f) => f.name === improved.name)?.code ?? "";
                    return <CodeDiff original={original} improved={improved.improvedCode} mode={diffMode} />;
                  })()}
                </div>
              </SectionPanel>
            </div>
          </div>

          <SectionPanel title="Explanation" eyebrow="Why it's better">
            <p className="text-muted text-sm leading-6">{result.explanation}</p>
          </SectionPanel>
        </div>
      ) : null}
    </div>
  );
}
