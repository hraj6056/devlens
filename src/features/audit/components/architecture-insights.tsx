"use client";

import { useRef, useState } from "react";
import { Check, Copy, FolderUp, GitBranch, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { StatusPill } from "@/src/components/dashboard/status-pill";
import { useAnalysisIngest } from "@/src/features/history-sync/use-analysis-ingest";
import { useRepoHistory, useRepos } from "@/src/features/pipeline/hooks/use-github";
import { useKeyFlag } from "@/src/features/settings/store";
import type { AnalysisInsight } from "@devlens/schema/analysis";
import { BuildStatusBanner } from "./build-status-banner";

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
      {insight.ai ? (
        <div className="border-accent/30 bg-accent/5 space-y-2 rounded-md border p-3">
          <p className="text-accent text-[10px] font-semibold tracking-wider uppercase">
            ✦ AI explanation &amp; fix · {insight.ai.path}
          </p>
          <p className="text-ink text-sm leading-6">{insight.ai.explanation}</p>
          <CodeBlock code={insight.ai.fix} />
        </div>
      ) : insight.boilerplate ? (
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
  const { report: uploaded, error: uploadError, busy, ingestFiles } = useAnalysisIngest();
  // Hydration-safe (see useKeyFlag) — avoids React #418 from the persisted token.
  const hasToken = useKeyFlag((s) => s.githubToken.trim().length > 0);
  const repos = useRepos();
  const [repo, setRepo] = useState<string | null>(null);
  const history = useRepoHistory(repo);
  const fileRef = useRef<HTMLInputElement>(null);

  const report = history.data?.analysis ?? uploaded;
  const check = history.data?.check ?? null;
  const error = history.isError
    ? history.error instanceof Error
      ? history.error.message
      : "Failed to read repo history"
    : uploadError;

  return (
    <SectionPanel title="Architecture insights" eyebrow="devlens analyze · .devlens/history">
      <div className="space-y-4">
        <p className="text-muted text-sm leading-6">
          Run <code className="font-mono text-xs">npx @devlens/cli analyze --dir ./src</code> in your repo (or
          let the CI cron), then load <code className="font-mono text-xs">.devlens/history</code> from GitHub
          or locally to see project-wide thread-offload + code-splitting fixes.
        </p>
        {hasToken ? (
          <div className="flex flex-wrap items-center gap-3">
            <GitBranch className="text-muted size-4" />
            <NativeSelect
              aria-label="Repository"
              className="h-9 w-full max-w-xs"
              value={repo ?? ""}
              onValueChange={setRepo}
              placeholder={repos.isLoading ? "Loading repos…" : "Load from a GitHub repo…"}
            >
              {(repos.data ?? []).map((r) => (
                <option key={r.id} value={r.fullName}>
                  {r.fullName}
                </option>
              ))}
            </NativeSelect>
            {history.isFetching ? <span className="text-faint font-mono text-xs">reading…</span> : null}
          </div>
        ) : null}
        <div className="flex flex-wrap items-center gap-2">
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

        {check ? (
          <BuildStatusBanner
            check={check}
            analysis={history.data?.analysis ?? null}
            runs={history.data?.runs ?? []}
          />
        ) : null}

        {report ? (
          <>
            {report.insights.length === 0 ? (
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
            )}

            {report.clientBoundaries?.length ? (
              <div className="space-y-1.5">
                <p className="text-faint font-mono text-[10px] tracking-wider uppercase">
                  Client boundary trace · why heavy deps ship
                </p>
                <ul className="divide-line-soft divide-y">
                  {report.clientBoundaries.map((b) => (
                    <li key={`${b.route}:${b.dep}`} className="space-y-0.5 py-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-ink font-mono text-xs">{b.dep}</span>
                        <StatusPill tone={b.lazy ? "good" : "warn"}>
                          {b.lazy ? "lazy chunk" : "entry bundle"}
                        </StatusPill>
                      </div>
                      <p className="text-faint truncate font-mono text-[10px]">
                        {b.route} → … → {b.dep}
                      </p>
                      {b.firstClientBoundary ? (
                        <p className="text-muted font-mono text-[10px]">
                          first &quot;use client&quot;: {b.firstClientBoundary}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </>
        ) : null}
      </div>
    </SectionPanel>
  );
}
