"use client";

import { useMemo, useState } from "react";
import { Check, ChevronDown, Copy, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { StatusPill } from "@/src/components/dashboard/status-pill";
import { formatBytes } from "../analyzer";
import { buildCaptureScript } from "../capture-script";
import { useHeapCapture } from "../use-heap-capture";
import { useMemoryAnalysis } from "../use-memory-analysis";
import type { MemoryGroup } from "../types";

function SizeBars({ items, max }: { items: MemoryGroup[]; max: number }) {
  return (
    <div className="space-y-3">
      {items.map((item) => (
        <div key={item.name} className="min-w-0">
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
      setActive("upload");
      upload.analyze(file);
    }
  }
  function handleCapture() {
    if (url.trim().length < 3) return;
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

  return (
    <div className="mx-auto w-full max-w-4xl min-w-0 space-y-4 sm:space-y-6">
      <SectionPanel title="Memory Snapshot" eyebrow="Capture live or upload a .heapsnapshot">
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

          <div className="flex flex-wrap items-center gap-3">
            <label className="border-line text-muted hover:text-ink inline-flex h-10 cursor-pointer items-center justify-center rounded-lg border px-4 text-sm font-medium transition-colors">
              <input
                type="file"
                accept=".heapsnapshot,application/json"
                onChange={handleFile}
                className="sr-only"
              />
              Upload .heapsnapshot
            </label>
            {upload.isAnalyzing ? (
              <span className="text-faint text-xs">Analyzing in a background worker…</span>
            ) : upload.fileName && active === "upload" ? (
              <span className="text-faint text-xs">Loaded: {upload.fileName}</span>
            ) : null}
          </div>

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
                <pre className="min-w-0 overflow-x-auto bg-[var(--code-bg)] p-4 font-mono text-xs leading-6 text-[var(--code-fg)]">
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
          <SectionPanel title="Overview" eyebrow="Self size (single pass)">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Stat label="Total self size" value={formatBytes(report.totalBytes)} />
              <Stat label="Nodes" value={report.nodeCount.toLocaleString()} />
              <Stat
                label="Detached nodes"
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

          <SectionPanel title="Suspected Leaks & Findings" eyebrow="Heuristic">
            <ul className="text-muted list-disc space-y-1 pl-5 text-sm leading-6">
              {report.suspectedLeaks.map((finding) => (
                <li key={finding}>{finding}</li>
              ))}
            </ul>
          </SectionPanel>

          <div className="grid gap-4 sm:gap-6 xl:grid-cols-2">
            <SectionPanel title="Heaviest Types" eyebrow="By self size">
              <SizeBars items={report.heaviestTypes} max={maxType} />
            </SectionPanel>
            <SectionPanel title="Heaviest Constructors" eyebrow="Object retainers">
              {report.heaviestConstructors.length > 0 ? (
                <SizeBars items={report.heaviestConstructors} max={maxCtor} />
              ) : (
                <p className="text-muted text-sm">No object constructors found.</p>
              )}
            </SectionPanel>
          </div>

          {report.duplicateStrings.length > 0 ? (
            <SectionPanel title="Duplicated Strings" eyebrow="Dedupe candidates">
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
        </div>
      ) : null}
    </div>
  );
}
