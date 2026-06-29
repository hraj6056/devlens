"use client";

import { useMemo, useState } from "react";
import { GitBranch, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { StatusPill } from "@/src/components/dashboard/status-pill";
import { useRepoHistory, useRepos } from "@/src/features/pipeline/hooks/use-github";
import { useKeyFlag } from "@/src/features/settings/store";
import { computeFileHeat, type FileHeat } from "../heatmap/aggregate";
import { useHeatExplain } from "../heatmap/use-heat-explain";
import type { HeatExplain } from "../heatmap/ai-schema";

const kb = (b: number) => `${Math.round(b / 1024)} KB`;
const shortFile = (f: string) => f.replace(/^.*\/(?=src\/|app\/|node_modules\/|packages\/)/, "");

/** Heat tier from a file's share of the hottest file — drives bar color. */
function tier(ratio: number): { bar: string; text: string } {
  if (ratio >= 0.66) return { bar: "bg-rose-500/70", text: "text-rose-600 dark:text-rose-400" };
  if (ratio >= 0.33) return { bar: "bg-amber-500/70", text: "text-amber-600 dark:text-amber-400" };
  return { bar: "bg-emerald-500/60", text: "text-emerald-600 dark:text-emerald-400" };
}

function HeatRow({
  f,
  max,
  explanation,
  pending,
  onExplain,
}: {
  f: FileHeat;
  max: number;
  explanation?: HeatExplain;
  pending: boolean;
  onExplain: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ratio = max > 0 ? f.heat / max : 0;
  const t = tier(ratio);
  return (
    <li className="border-line-soft border-b py-2 last:border-0">
      <button type="button" onClick={() => setOpen((o) => !o)} className="w-full text-left">
        <div className="flex items-center justify-between gap-3">
          <span className="text-ink min-w-0 truncate font-mono text-xs">{shortFile(f.file)}</span>
          <span className={`shrink-0 font-mono text-[11px] tabular-nums ${t.text}`}>{kb(f.heat)}</span>
        </div>
        <div className="bg-fill mt-1 h-2 w-full overflow-hidden rounded-full">
          <div className={`h-full rounded-full ${t.bar}`} style={{ width: `${Math.max(3, ratio * 100)}%` }} />
        </div>
      </button>

      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {f.unusedBytes > 0 ? <Chip>{kb(f.unusedBytes)} unused JS</Chip> : null}
        {f.memoryBytes > 0 ? <Chip>{kb(f.memoryBytes)} heap</Chip> : null}
        {f.leakBytes > 0 ? <Chip tone="bad">{kb(f.leakBytes)} leak</Chip> : null}
        {f.insightCount > 0 ? (
          <Chip>
            {f.insightCount} insight{f.insightCount === 1 ? "" : "s"}
          </Chip>
        ) : null}
      </div>

      {open ? (
        <div className="mt-2 space-y-2">
          <ul className="divide-line-soft divide-y">
            {f.contributors.map((c, i) => (
              <li key={i} className="flex items-center justify-between gap-2 py-1 text-[11px]">
                <span className="text-muted font-mono">
                  {c.label}
                  {c.line ? `:${c.line}` : ""}
                </span>
                {c.bytes ? <span className="text-faint font-mono tabular-nums">{kb(c.bytes)}</span> : null}
              </li>
            ))}
          </ul>

          {explanation ? (
            <div className="border-accent/30 bg-accent/5 space-y-2 rounded-md border p-3">
              <p className="text-ink text-sm leading-6">{explanation.explanation}</p>
              <pre className="min-w-0 overflow-x-auto rounded-md bg-(--code-bg) p-2.5 font-mono text-xs text-(--code-fg)">
                <code>{explanation.fix}</code>
              </pre>
            </div>
          ) : (
            <Button type="button" variant="outline" size="sm" onClick={onExplain} disabled={pending}>
              <Sparkles className="size-3.5" />
              {pending ? "Explaining…" : "Explain with AI"}
            </Button>
          )}
        </div>
      ) : null}
    </li>
  );
}

function Chip({ children, tone }: { children: React.ReactNode; tone?: "bad" }) {
  return (
    <span
      className={`rounded-full px-2 py-0.5 font-mono text-[10px] ${
        tone === "bad" ? "bg-rose-500/15 text-rose-600 dark:text-rose-400" : "border-line text-muted border"
      }`}
    >
      {children}
    </span>
  );
}

/** Studio /audit "Heat map" tab — unified per-file perf heat from the latest analysis + run. */
export function HeatMap() {
  const hasToken = useKeyFlag((s) => s.githubToken.trim().length > 0);
  const repos = useRepos();
  const [repo, setRepo] = useState<string | null>(null);
  const history = useRepoHistory(repo);
  const explain = useHeatExplain();
  const [explanations, setExplanations] = useState<Record<string, HeatExplain>>({});
  const [pendingFile, setPendingFile] = useState<string | null>(null);

  const heat = useMemo(
    () => computeFileHeat(history.data?.analysis ?? null, history.data?.runs.at(-1) ?? null),
    [history.data],
  );
  const max = heat[0]?.heat ?? 0;

  function onExplain(f: FileHeat) {
    setPendingFile(f.file);
    explain.mutate(f, {
      onSuccess: (r) => setExplanations((m) => ({ ...m, [r.file]: r })),
      onSettled: () => setPendingFile(null),
    });
  }

  return (
    <SectionPanel title="Performance heat map" eyebrow="unified per-file · analysis + run">
      <div className="space-y-4">
        <p className="text-muted text-sm leading-6">
          One score per source file — unused JS, retained heap, session-leak bytes, and architectural
          insights, all source-mapped from <code className="font-mono text-xs">.devlens/history</code>.
          Hottest first. Open a row for the contributing lines + an AI explanation.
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
        ) : (
          <StatusPill tone="neutral">Add a GitHub token in Settings to load a repo</StatusPill>
        )}

        {explain.isError ? <p className="text-faint text-xs">{explain.error.message}</p> : null}

        {heat.length === 0 ? (
          <p className="text-muted text-sm">
            {repo
              ? "No source-mapped signals in this repo's latest run."
              : "Pick a repo to build the heat map."}
          </p>
        ) : (
          <ul>
            {heat.slice(0, 20).map((f) => (
              <HeatRow
                key={f.file}
                f={f}
                max={max}
                explanation={explanations[f.file]}
                pending={pendingFile === f.file}
                onExplain={() => onExplain(f)}
              />
            ))}
          </ul>
        )}
      </div>
    </SectionPanel>
  );
}
