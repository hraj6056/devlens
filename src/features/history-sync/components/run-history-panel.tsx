"use client";

import { FolderGit2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { useRunIngest } from "../use-run-ingest";

const kb = (b: number) => `${Math.round(b / 1024)} KB`;
const mb = (b: number) => `${Math.round(b / 1024 / 1024)} MB`;

/** Reads .devlens/history (CLI output) from the repo via File System Access — the
 *  operator's view of automated CI runs, no server. Runtime data (coverage/a11y/heap). */
export function RunHistoryPanel() {
  const { runs, error, busy, supported, ingest } = useRunIngest();
  const latest = runs.at(-1);

  return (
    <SectionPanel title="CI run history" eyebrow="Repo · .devlens/history">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={ingest} disabled={busy || !supported} className="h-9">
            <FolderGit2 className="size-4" />
            {busy ? "Reading…" : "Connect .devlens/history"}
          </Button>
          {runs.length > 0 ? (
            <span className="text-faint font-mono text-xs">{runs.length} run(s) loaded</span>
          ) : null}
        </div>
        <p className="text-muted text-xs leading-5">
          Point this at your repo’s <code className="font-mono">.devlens/history</code> folder (written by{" "}
          <code className="font-mono">devlens run</code> in CI). Read locally — nothing uploaded.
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
