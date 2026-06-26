"use client";

import { useRef, useState } from "react";
import { FolderUp, GitBranch, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { StatusPill } from "@/src/components/dashboard/status-pill";
import { useRepoHistory, useRepos } from "@/src/features/pipeline/hooks/use-github";
import { useKeyFlag } from "@/src/features/settings/store";
import { useRunIngest } from "../use-run-ingest";

const kb = (b: number) => `${Math.round(b / 1024)} KB`;
const mb = (b: number) => `${Math.round(b / 1024 / 1024)} MB`;

/** Strip the bundler scheme (turbopack:///, webpack://…) + leading ./ noise. */
const prettySource = (file: string) =>
  file
    .replace(/^[a-z-]+:\/\/[^/]*\//i, "")
    .replace(/^\[project\]\//, "")
    .replace(/^\.\//, "");

/** Studio CI panel: load .devlens/history straight from a GitHub repo (the cron's
 *  output) via the contents API, or upload locally. Runtime data (coverage/a11y/heap). */
export function RunHistoryPanel() {
  const { runs: uploaded, error: uploadError, busy, ingestFiles } = useRunIngest();
  // Hydration-safe (see useKeyFlag) — avoids React #418 from the persisted token.
  const hasToken = useKeyFlag((s) => s.githubToken.trim().length > 0);
  const repos = useRepos();
  const [repo, setRepo] = useState<string | null>(null);
  const history = useRepoHistory(repo);
  const fileRef = useRef<HTMLInputElement>(null);

  const runs = history.data?.runs.length ? history.data.runs : uploaded;
  const latest = runs.at(-1);
  const error = history.isError
    ? history.error instanceof Error
      ? history.error.message
      : "Failed to read repo history"
    : uploadError;

  return (
    <SectionPanel title="Automated pipeline" eyebrow="CI · .devlens/history">
      <div className="space-y-4">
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
        ) : (
          <StatusPill tone="neutral">Add a GitHub token in Settings to auto-load</StatusPill>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={(el) => el?.setAttribute("webkitdirectory", "")}
            type="file"
            hidden
            id="run-folder-input"
            onChange={(e) => ingestFiles(e.target.files)}
          />
          <Button
            onClick={() => document.getElementById("run-folder-input")?.click()}
            disabled={busy}
            variant="outline"
            className="h-8"
          >
            <FolderUp className="size-4" /> Upload folder
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            multiple
            hidden
            onChange={(e) => ingestFiles(e.target.files)}
          />
          <Button onClick={() => fileRef.current?.click()} disabled={busy} variant="outline" className="h-8">
            <Upload className="size-4" /> Upload files
          </Button>
          {runs.length > 0 ? (
            <span className="text-faint font-mono text-xs">{runs.length} run(s)</span>
          ) : null}
        </div>

        <p className="text-muted text-xs leading-5">
          Pick a repo to read <code className="font-mono">.devlens/history</code> (written by{" "}
          <code className="font-mono">devlens run</code> in CI) directly from GitHub, or upload the
          folder/files locally (macOS <kbd>⌘⇧.</kbd> reveals dotfolders). All client-side — nothing leaves
          your browser.
        </p>

        {error ? <p className="text-faint text-xs">{error}</p> : null}

        {latest?.runtime ? (
          <>
            <p className="text-faint font-mono text-[10px] tracking-wider uppercase">
              Latest · {new Date(latest.ts).toLocaleString()} · {latest.url}
            </p>
            <div className="grid min-w-0 grid-cols-3 gap-3">
              {[
                { label: "A11y issues", value: String(latest.runtime.accessibility.violations.length) },
                { label: "Unused JS", value: kb(latest.runtime.totalUnusedBytes) },
                { label: "JS heap", value: mb(latest.runtime.heap.jsHeapUsed) },
              ].map((s) => (
                <div key={s.label} className="tile p-3">
                  <p className="text-faint text-[10px] font-semibold tracking-wider uppercase">{s.label}</p>
                  <p className="text-ink mt-1 font-mono text-lg font-semibold tabular-nums">{s.value}</p>
                </div>
              ))}
            </div>
            {(() => {
              const hotspots = latest.runtime.coverage.filter((c) => c.source).slice(0, 6);
              return hotspots.length ? (
                <div className="space-y-1">
                  <p className="text-faint font-mono text-[10px] tracking-wider uppercase">
                    Unused-JS hotspots → source
                  </p>
                  <ul className="divide-line-soft divide-y">
                    {hotspots.map((c) => (
                      <li key={c.url} className="flex items-center justify-between gap-3 py-1.5 text-xs">
                        <span className="text-ink min-w-0 truncate font-mono">
                          {prettySource(c.source!.file)}:{c.source!.line}
                          {c.source!.name ? <span className="text-faint"> · {c.source!.name}</span> : null}
                        </span>
                        <span className="text-muted shrink-0 font-mono tabular-nums">
                          {kb(c.unusedBytes)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null;
            })()}

            {(() => {
              const mem = latest.runtime.memoryHotspots ?? [];
              return mem.length ? (
                <div className="space-y-1">
                  <p className="text-faint font-mono text-[10px] tracking-wider uppercase">
                    Memory allocation hotspots → source
                  </p>
                  <ul className="divide-line-soft divide-y">
                    {mem.slice(0, 6).map((m) => (
                      <li
                        key={`${m.file}:${m.line}:${m.column}`}
                        className="flex items-center justify-between gap-3 py-1.5 text-xs"
                      >
                        <span className="text-ink min-w-0 truncate font-mono">
                          {prettySource(m.file)}:{m.line}
                          <span className="text-faint"> · {m.functionName}</span>
                        </span>
                        <span className="text-warn shrink-0 font-mono tabular-nums">{kb(m.bytes)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null;
            })()}

            {(() => {
              const s = latest.runtime.sessionLeaks;
              if (!s) return null;
              const retained = s.hotspots.reduce((n, h) => n + h.bytes, 0);
              return (
                <div className="space-y-1">
                  <p className="text-faint font-mono text-[10px] tracking-wider uppercase">
                    Interactive session leaks → source · {s.iterations}× loop · {kb(retained)} retained
                    post-GC
                  </p>
                  {s.hotspots.length === 0 ? (
                    <p className="text-muted text-xs">
                      No allocations survived the {s.iterations}-iteration loop — no compounding leak
                      detected.
                    </p>
                  ) : (
                    <ul className="divide-line-soft divide-y">
                      {s.hotspots.slice(0, 6).map((h) => (
                        <li
                          key={`${h.file}:${h.line}:${h.column}`}
                          className="flex items-center justify-between gap-3 py-1.5 text-xs"
                        >
                          <span className="text-ink min-w-0 truncate font-mono">
                            {prettySource(h.file)}:{h.line}
                            <span className="text-faint"> · {h.functionName}</span>
                          </span>
                          <span className="text-bad shrink-0 font-mono tabular-nums">{kb(h.bytes)}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {s.memoryTimeline && s.memoryTimeline.length >= 2
                    ? (() => {
                        const tl = s.memoryTimeline;
                        const slope = tl[tl.length - 1] - tl[0];
                        const climbing = slope > 256 * 1024; // >256KB across the loop
                        return (
                          <p
                            className={`font-mono text-[11px] ${climbing ? "text-bad" : "text-muted"}`}
                            title={tl.map((b) => kb(b)).join(" → ")}
                          >
                            Heap curve: {kb(tl[0])} → {kb(tl[tl.length - 1])} ({slope >= 0 ? "+" : ""}
                            {kb(slope)} over {tl.length} iters) ·{" "}
                            {climbing ? "climbing — likely leak" : "flat — stable"}
                          </p>
                        );
                      })()
                    : null}

                  {s.blockingCalls && s.blockingCalls.length > 0 ? (
                    <ul className="divide-line-soft divide-y">
                      {s.blockingCalls.slice(0, 6).map((b, i) => (
                        <li key={i} className="flex items-center justify-between gap-3 py-1.5 text-xs">
                          <span className="min-w-0 truncate font-mono">
                            <span className={b.kind === "slow-request" ? "text-warn" : "text-bad"}>
                              [{b.kind}]
                            </span>{" "}
                            <span className="text-muted">
                              {b.method ? `${b.method} ` : ""}
                              {b.url ? prettySource(b.url) : "main-thread task"}
                            </span>
                          </span>
                          <span className="text-faint shrink-0 font-mono tabular-nums">
                            {Math.round(b.durationMs)}ms
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              );
            })()}

            {runs.length > 1 ? (
              <div className="space-y-1">
                <p className="text-faint font-mono text-[10px] tracking-wider uppercase">
                  Unused JS over runs
                </p>
                <ul className="divide-line-soft divide-y">
                  {runs
                    .slice(-6)
                    .reverse()
                    .map((r) => (
                      <li key={r.ts} className="flex items-center justify-between py-1.5 text-xs">
                        <span className="text-muted font-mono">{new Date(r.ts).toLocaleDateString()}</span>
                        <span className="text-ink font-mono tabular-nums">
                          {r.runtime ? kb(r.runtime.totalUnusedBytes) : "—"}
                        </span>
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
