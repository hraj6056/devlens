"use client";

import { useMemo, useState } from "react";
import { Check, ChevronDown, Copy, Upload, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { KeysRequired } from "@/src/components/dashboard/keys-required";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { StatusPill } from "@/src/components/dashboard/status-pill";
import { useArchiveReport } from "@/src/features/history/archive";
import { useKeyFlag } from "@/src/features/settings/store";
import { ReportExport } from "@/src/lib/report-export";
import { formatBytes } from "../analyzer";
import { buildCaptureScript } from "../capture-script";
import { memoryReportToMarkdown } from "../markdown";
import { useHeapCapture } from "../use-heap-capture";
import { useMemoryAi } from "../use-memory-ai";
import { useMemoryAnalysis } from "../use-memory-analysis";
import type { MemoryGroup, MemoryReport } from "../types";

type MemoryAi = ReturnType<typeof useMemoryAi>;

function severityTone(s: "High" | "Medium" | "Low") {
  return s === "High" ? "warn" : s === "Low" ? "good" : "neutral";
}

function MemoryAiPanel({ report, ai }: { report: MemoryReport; ai: MemoryAi }) {
  const hasGemini = useKeyFlag((s) => s.geminiKey.trim().length > 0);
  const result = ai.data;

  return (
    <SectionPanel title="AI Explanation" eyebrow="Gemini reads the heap">
      {!hasGemini ? (
        <KeysRequired engine="Gemini" compact />
      ) : result ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <StatusPill
              tone={
                result.verdict === "Healthy" ? "good" : result.verdict === "Leak likely" ? "warn" : "neutral"
              }
            >
              {result.verdict}
            </StatusPill>
            <Button onClick={() => ai.mutate(report)} variant="outline" size="sm" disabled={ai.isPending}>
              Regenerate
            </Button>
          </div>
          <p className="text-ink text-sm leading-6">{result.summary}</p>
          <div className="space-y-3">
            {result.insights.map((it) => (
              <div key={it.title} className="border-line rounded-lg border p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-ink min-w-0 font-semibold wrap-break-word">{it.title}</h4>
                  <StatusPill tone={severityTone(it.severity)}>{it.severity}</StatusPill>
                </div>
                <p className="text-muted mt-1.5 text-sm leading-6">{it.detail}</p>
                <p className="text-accent mt-1.5 text-sm leading-6">→ {it.fix}</p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {ai.isError ? (
            <p className="text-bad text-sm font-medium">
              {ai.error instanceof Error ? ai.error.message : "Explanation failed"}
            </p>
          ) : (
            <p className="text-muted text-sm leading-6">
              Let Gemini explain these numbers in plain English and suggest concrete fixes.
            </p>
          )}
          <Button onClick={() => ai.mutate(report)} disabled={ai.isPending}>
            {ai.isPending ? "Analyzing…" : "Explain with AI"}
          </Button>
        </div>
      )}
    </SectionPanel>
  );
}

// Plain-English names for V8 heap node types.
const TYPE_LABEL: Record<string, string> = {
  native: "Native / DOM (browser-owned)",
  code: "Compiled JavaScript",
  "object shape": "Object shapes (hidden classes)",
  array: "Arrays",
  object: "Objects",
  string: "Strings",
  "concatenated string": "Joined strings",
  "sliced string": "Substrings",
  closure: "Function closures",
  regexp: "Regular expressions",
  number: "Numbers",
  symbol: "Symbols",
  hidden: "V8 internal",
  synthetic: "V8 internal (synthetic)",
};
const labelType = (name: string) => TYPE_LABEL[name] ?? name;

function Hint({ children }: { children: React.ReactNode }) {
  return <p className="text-faint mb-3 text-xs leading-5">{children}</p>;
}

function SizeBars({ items, max }: { items: MemoryGroup[]; max: number }) {
  return (
    <div className="space-y-3">
      {items.map((item, i) => (
        <div key={`${item.name}-${i}`} className="min-w-0">
          <div className="mb-1 flex items-center justify-between gap-3 text-sm">
            <span className="text-ink min-w-0 truncate font-mono text-xs">
              {item.name} <span className="text-faint">×{item.count.toLocaleString()}</span>
            </span>
            <span className="text-faint shrink-0">{formatBytes(item.bytes)}</span>
          </div>
          <div className="bg-fill h-1.5 overflow-hidden rounded-full">
            <div
              className="from-accent-dim to-accent h-full rounded-full bg-gradient-to-r"
              style={{
                width: `${max > 0 ? Math.max(2, (item.bytes / max) * 100) : 0}%`,
                boxShadow: "0 0 12px -2px var(--color-accent-glow)",
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "warn" }) {
  return (
    <div className="border-line rounded-md border p-3">
      <p className="text-faint text-xs font-semibold tracking-wide uppercase">{label}</p>
      <p className={`mt-1 text-lg font-semibold ${tone === "warn" ? "text-warn" : "text-ink"}`}>{value}</p>
    </div>
  );
}

export function MemoryAnalyzer() {
  const live = useHeapCapture();
  const upload = useMemoryAnalysis();
  const ai = useMemoryAi();
  const [url, setUrl] = useState("");
  const [active, setActive] = useState<"live" | "upload" | null>(null);
  const [scriptOpen, setScriptOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const report = active === "live" ? live.report : active === "upload" ? upload.report : null;
  const error = active === "live" ? live.error : active === "upload" ? upload.error : null;
  const busy = live.isCapturing || upload.isAnalyzing;
  const script = useMemo(() => buildCaptureScript(url), [url]);

  function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) {
      ai.reset(); // drop the previous snapshot's AI explanation
      setActive("upload");
      upload.analyze(file);
    }
  }
  function handleCapture() {
    if (url.trim().length < 3) return;
    ai.reset(); // drop the previous snapshot's AI explanation
    setActive("live");
    live.capture(url);
  }
  async function copyScript() {
    try {
      await navigator.clipboard.writeText(script);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked */
    }
  }

  const maxType = report?.heaviestTypes[0]?.bytes ?? 0;
  const maxCtor = report?.heaviestConstructors[0]?.bytes ?? 0;
  const exportTarget = active === "live" ? (live.capturedUrl ?? undefined) : (upload.fileName ?? undefined);
  const exportName = `devlens-memory-${(exportTarget ?? "snapshot").replace(/[^a-z0-9]+/gi, "-").slice(0, 40)}.md`;

  useArchiveReport(
    report
      ? {
          id: `memory:${exportTarget ?? "snapshot"}`,
          kind: "memory",
          title: exportTarget ?? "Heap snapshot",
          subtitle: `${formatBytes(report.totalBytes)} · ${report.detachedNodeCount} detached`,
          markdown: memoryReportToMarkdown(report, { target: exportTarget, ai: ai.data }),
        }
      : null,
  );

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6">
      <SectionPanel title="Capture" eyebrow="Live URL or upload a .heapsnapshot">
        <div className="space-y-4">
          <p className="text-muted text-sm leading-6">
            Capture a live heap snapshot of any public URL (headless Chrome runs server-side), or upload a{" "}
            <code className="font-mono text-xs">.heapsnapshot</code> exported from Chrome DevTools → Memory.
            Analysis finds detached DOM nodes, the heaviest retainers, and duplicated strings.
          </p>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              type="text"
              inputMode="url"
              placeholder="https://example.com"
              className="h-10"
            />
            <Button
              onClick={handleCapture}
              disabled={busy || url.trim().length < 3}
              className="h-10 shrink-0"
            >
              <Zap className="size-4" />
              {live.isCapturing ? "Capturing…" : "Capture live"}
            </Button>
          </div>

          <div className="flex items-center gap-3">
            <div className="border-line-soft h-px flex-1" />
            <span className="text-faint text-xs font-medium">or upload a file</span>
            <div className="border-line-soft h-px flex-1" />
          </div>

          <label className="border-line hover:border-accent/60 hover:bg-fill/50 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-6 text-center transition-colors">
            <input
              type="file"
              accept=".heapsnapshot,application/json"
              onChange={handleFile}
              className="sr-only"
            />
            <Upload className="text-muted size-5" />
            <span className="text-ink text-sm font-medium">Upload a .heapsnapshot</span>
            <span className="text-faint text-xs">
              {upload.isAnalyzing
                ? "Analyzing in a background worker…"
                : upload.fileName && active === "upload"
                  ? `Loaded: ${upload.fileName}`
                  : "Exported from Chrome DevTools → Memory → Take heap snapshot → Save"}
            </span>
          </label>

          <div>
            <button
              type="button"
              onClick={() => setScriptOpen((v) => !v)}
              aria-expanded={scriptOpen}
              className="text-muted hover:text-ink inline-flex items-center gap-1 text-xs font-medium transition-colors"
            >
              <ChevronDown className={`size-3.5 transition-transform ${scriptOpen ? "rotate-180" : ""}`} />
              Prefer to capture locally? Generate a Puppeteer script
            </button>
            {scriptOpen ? (
              <div className="border-line mt-2 min-w-0 overflow-hidden rounded-lg border">
                <div className="border-line bg-surface flex items-center justify-between border-b px-3 py-2">
                  <span className="text-faint font-mono text-[11px]">devlens-heap-capture.mjs</span>
                  <button
                    type="button"
                    onClick={copyScript}
                    className="text-muted hover:text-ink inline-flex items-center gap-1.5 font-mono text-[11px]"
                  >
                    {copied ? <Check className="text-good size-3.5" /> : <Copy className="size-3.5" />}
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>
                <pre className="min-w-0 overflow-x-auto bg-(--code-bg) p-4 font-mono text-xs leading-6 text-(--code-fg)">
                  <code>{script}</code>
                </pre>
              </div>
            ) : null}
          </div>
        </div>
      </SectionPanel>

      {error ? (
        <div className="border-bad/30 bg-bad/10 text-bad rounded-lg border p-4 text-sm font-medium">
          {error}
        </div>
      ) : null}

      {report ? (
        <div className="space-y-4 sm:space-y-6">
          <div className="flex items-center justify-between gap-3">
            <span className="text-faint font-mono text-[10px] tracking-[0.16em] uppercase">
              Export report
            </span>
            <ReportExport
              markdown={memoryReportToMarkdown(report, { target: exportTarget, ai: ai.data })}
              filename={exportName}
            />
          </div>

          <SectionPanel title="At a glance" eyebrow="Plain-English summary">
            <p className="text-muted text-sm leading-6">
              This page&apos;s JavaScript heap holds{" "}
              <strong className="text-ink">{formatBytes(report.totalBytes)}</strong> across{" "}
              <strong className="text-ink">{report.nodeCount.toLocaleString()}</strong> objects. The biggest
              chunk is <strong className="text-ink">{labelType(report.heaviestTypes[0]?.name ?? "")}</strong>{" "}
              ({formatBytes(report.heaviestTypes[0]?.bytes ?? 0)}).{" "}
              {report.detachedNodeCount > 0 ? (
                <span className="text-warn">
                  {report.detachedNodeCount} detached DOM node(s) found — a likely leak.
                </span>
              ) : (
                <span className="text-good">No detached DOM nodes — no obvious leak.</span>
              )}
            </p>
          </SectionPanel>

          <SectionPanel title="Overview" eyebrow="The numbers">
            <Hint>
              <strong className="text-muted">Self size</strong> = bytes each object owns directly (not what it
              points to). Exact and fast; true “retained” size needs a dominator tree.
            </Hint>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Stat label="Total self size" value={formatBytes(report.totalBytes)} />
              <Stat label="Objects" value={report.nodeCount.toLocaleString()} />
              <Stat
                label="Detached DOM"
                value={report.detachedNodeCount.toLocaleString()}
                tone={report.detachedNodeCount > 0 ? "warn" : undefined}
              />
              <Stat
                label="Detached size"
                value={formatBytes(report.detachedBytes)}
                tone={report.detachedBytes > 0 ? "warn" : undefined}
              />
            </div>
          </SectionPanel>

          <SectionPanel title="What to look at" eyebrow="Findings">
            <Hint>Heuristic flags — worth checking, not guaranteed problems.</Hint>
            <ul className="text-muted list-disc space-y-1 pl-5 text-sm leading-6">
              {report.suspectedLeaks.map((finding) => (
                <li key={finding}>{finding}</li>
              ))}
            </ul>
          </SectionPanel>

          <div className="grid gap-4 sm:gap-6 xl:grid-cols-2">
            <SectionPanel title="Where the memory goes" eyebrow="By kind">
              <Hint>
                The kind of thing filling the heap. Native/DOM and compiled JS are mostly browser/framework
                overhead; watch the Strings, Arrays and Objects your code creates.
              </Hint>
              <SizeBars
                items={report.heaviestTypes.map((t) => ({ ...t, name: labelType(t.name) }))}
                max={maxType}
              />
            </SectionPanel>
            <SectionPanel title="Heaviest object classes" eyebrow="By constructor">
              <Hint>Your classes by total self size. Growth here between snapshots points to a leak.</Hint>
              {report.heaviestConstructors.length > 0 ? (
                <SizeBars items={report.heaviestConstructors} max={maxCtor} />
              ) : (
                <p className="text-muted text-sm">No object constructors found.</p>
              )}
            </SectionPanel>
          </div>

          {report.duplicateStrings.length > 0 ? (
            <SectionPanel title="Duplicated Strings" eyebrow="Dedupe candidates">
              <Hint>Identical string values repeated many times — candidates to intern/cache once.</Hint>
              <ul className="space-y-2">
                {report.duplicateStrings.map((s) => (
                  <li
                    key={s.name}
                    className="border-line flex items-center justify-between gap-3 rounded-md border p-3"
                  >
                    <span className="text-ink min-w-0 truncate font-mono text-xs">{s.name}</span>
                    <div className="flex shrink-0 items-center gap-2">
                      <StatusPill>{s.count.toLocaleString()}×</StatusPill>
                      <span className="text-faint font-mono text-xs">{formatBytes(s.bytes)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </SectionPanel>
          ) : null}

          <MemoryAiPanel report={report} ai={ai} />
        </div>
      ) : null}
    </div>
  );
}
