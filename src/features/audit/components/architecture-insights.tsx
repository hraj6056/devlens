"use client";

import { useRef, useState } from "react";
import { Check, Copy, FolderGit2, FolderUp, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { StatusPill } from "@/src/components/dashboard/status-pill";
import { useAnalysisIngest } from "@/src/features/history-sync/use-analysis-ingest";
import type { AnalysisInsight } from "@devlens/schema/analysis";

const KIND_LABEL: Record<AnalysisInsight["kind"], string> = {
  "thread-offload": "Thread off-loading",
  "dynamic-import": "Code-splitting",
};

function CodeBlock({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          navigator.clipboard?.writeText(code);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
        className="border-line bg-surface text-muted hover:text-ink absolute top-2 right-2 inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px]"
      >
        {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
        {copied ? "Copied" : "Copy"}
      </button>
      <pre className="min-w-0 overflow-x-auto rounded-md bg-(--code-bg) p-3 font-mono text-xs leading-6 text-(--code-fg)">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function InsightCard({ insight }: { insight: AnalysisInsight }) {
  return (
    <div className="border-line min-w-0 space-y-3 rounded-lg border p-4">
      <div className="flex flex-wrap items-center gap-2">
        <StatusPill tone={insight.kind === "thread-offload" ? "warn" : "neutral"}>
          {KIND_LABEL[insight.kind]}
        </StatusPill>
        <span className="text-faint font-mono text-[10px]">{insight.id}</span>
        <span className="text-faint font-mono text-[10px]">
          {insight.file}:{insight.line}
        </span>
      </div>
      <p className="text-ink text-sm">
        {insight.symbol ? <code className="text-accent font-mono text-xs">{insight.symbol}</code> : null}{" "}
        {insight.message}
      </p>
      {insight.snippet ? (
        <div>
          <p className="text-faint mb-1 text-[10px] font-semibold tracking-wider uppercase">
            Detected source
          </p>
          <pre className="text-muted border-line min-w-0 overflow-x-auto rounded-md border p-2.5 font-mono text-xs">
            <code>{insight.snippet}</code>
          </pre>
        </div>
      ) : null}
      {insight.boilerplate ? (
        <div>
          <p className="text-faint mb-1 text-[10px] font-semibold tracking-wider uppercase">Actionable fix</p>
          <CodeBlock code={insight.boilerplate} />
        </div>
      ) : (
        <p className="text-muted text-xs">{insight.action}</p>
      )}
    </div>
  );
}

/** Studio /audit "Architecture" tab — hydrates devlens analyze output (.devlens/history). */
export function ArchitectureInsights() {
  const { report, error, busy, supported, ingest, ingestFiles } = useAnalysisIngest();
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <SectionPanel title="Architecture insights" eyebrow="devlens analyze · .devlens/history">
      <div className="space-y-4">
        <p className="text-muted text-sm leading-6">
          Run <code className="font-mono text-xs">npx @devlens/cli analyze --dir ./src</code> in your repo,
          then load its <code className="font-mono text-xs">.devlens/history</code> folder to see project-wide
          thread-offload and code-splitting opportunities with copy-paste fixes.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {supported ? (
            <Button onClick={ingest} disabled={busy} className="h-9">
              <FolderGit2 className="size-4" />
              {busy ? "Reading…" : "Load from .devlens/history"}
            </Button>
          ) : null}
          <input
            ref={(el) => el?.setAttribute("webkitdirectory", "")}
            type="file"
            hidden
            id="analysis-folder-input"
            onChange={(e) => ingestFiles(e.target.files)}
          />
          <Button
            onClick={() => document.getElementById("analysis-folder-input")?.click()}
            disabled={busy}
            variant="outline"
            className="h-9"
          >
            <FolderUp className="size-4" />
            Upload folder
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(e) => ingestFiles(e.target.files)}
          />
          <Button onClick={() => fileRef.current?.click()} disabled={busy} variant="outline" className="h-9">
            <Upload className="size-4" />
            Upload file
          </Button>
        </div>
        <p className="text-faint text-xs leading-5">
          Tip: <strong>Upload folder</strong> → pick <code className="font-mono">.devlens/history</code> (on
          macOS, <kbd>⌘⇧.</kbd> reveals hidden dotfolders in the picker), or <strong>Upload file</strong> for{" "}
          <code className="font-mono">analysis_latest.json</code>.
        </p>

        {error ? <p className="text-faint text-xs">{error}</p> : null}

        {report ? (
          report.insights.length === 0 ? (
            <p className="text-muted text-sm">
              No architectural insights — clean across {report.filesScanned} files.
            </p>
          ) : (
            <>
              <p className="text-faint font-mono text-[10px] tracking-wider uppercase">
                {report.insights.length} insight(s) · {report.filesScanned} files ·{" "}
                {new Date(report.ts).toLocaleString()}
              </p>
              <div className="space-y-3">
                {report.insights.map((i) => (
                  <InsightCard key={i.id} insight={i} />
                ))}
              </div>
            </>
          )
        ) : null}
      </div>
    </SectionPanel>
  );
}
