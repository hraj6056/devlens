"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Check, Copy, ExternalLink, GitPullRequest, RefreshCw } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { KeysRequired } from "@/src/components/dashboard/keys-required";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { StatusPill } from "@/src/components/dashboard/status-pill";
import { useKeysStore } from "@/src/features/settings/store";
import { useHydrated } from "@/src/lib/use-hydrated";
import { useRepos, usePullRequests } from "../hooks/use-github";
import { buildDevLensWorkflow } from "../workflow";

export function PipelineDashboard() {
  // Gate on hydration: the persisted token is absent in server HTML. Reading it on
  // the first client render flips KeysRequired→Connected and trips React #418 — the
  // tree gets regenerated, which is the "Cadence select flickers / won't change" bug.
  const hydrated = useHydrated();
  const tokenPresent = useKeysStore((s) => s.githubToken.trim().length > 0);
  const hasToken = hydrated && tokenPresent;

  if (!hydrated) {
    return <div className="min-w-0" aria-hidden />;
  }
  if (!hasToken) {
    return (
      <div className="min-w-0">
        <KeysRequired engine="GitHub" />
      </div>
    );
  }
  return <Connected />;
}

function Connected() {
  const repos = useRepos();
  const [selected, setSelected] = useState<string | null>(null);
  const prs = usePullRequests(selected);

  const selectedRepo = useMemo(
    () => repos.data?.find((r) => r.fullName === selected) ?? null,
    [repos.data, selected],
  );

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6">
      <SectionPanel title="How the loop works" eyebrow="One pipeline, no backend">
        <div className="text-muted flex flex-col gap-2 text-sm leading-6 sm:flex-row sm:items-center sm:gap-3">
          <span className="text-ink font-medium">This workflow</span>
          <ArrowRight className="text-faint hidden size-4 shrink-0 sm:block" />
          <span>
            runs the DevLens CLI in CI and commits{" "}
            <code className="text-ink font-mono text-xs">.devlens/history</code> to your repo
          </span>
          <ArrowRight className="text-faint hidden size-4 shrink-0 sm:block" />
          <span>
            the <span className="text-ink font-medium">dashboard</span> reads that folder back over the GitHub
            API — Architecture insights from <code className="text-ink font-mono text-xs">analyze</code>,
            runtime metrics from <code className="text-ink font-mono text-xs">run</code>.
          </span>
        </div>
      </SectionPanel>

      <SectionPanel title="Repository" eyebrow="Connected via GitHub">
        {repos.isLoading ? (
          <div className="skeleton h-10 w-full rounded-md" aria-hidden />
        ) : repos.isError ? (
          <ErrorRow message={repos.error instanceof Error ? repos.error.message : "Failed to load repos"} />
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <Select value={selected ?? undefined} onValueChange={setSelected}>
              <SelectTrigger className="h-10 w-full max-w-md" aria-label="Repository">
                <SelectValue placeholder="Select a repository…" />
              </SelectTrigger>
              <SelectContent>
                {repos.data?.map((repo) => (
                  <SelectItem key={repo.id} value={repo.fullName}>
                    {repo.fullName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedRepo ? (
              <div className="text-faint flex items-center gap-2 font-mono text-xs">
                <StatusPill tone={selectedRepo.private ? "warn" : "good"}>
                  {selectedRepo.private ? "private" : "public"}
                </StatusPill>
                {selectedRepo.language ? <span>{selectedRepo.language}</span> : null}
                <span>★ {selectedRepo.stars}</span>
              </div>
            ) : null}
          </div>
        )}
      </SectionPanel>

      {selected ? (
        <SectionPanel
          title="Open Pull Requests"
          eyebrow={prs.data ? `${prs.data.length} open` : "Live from GitHub"}
        >
          {prs.isLoading ? (
            <div className="space-y-2" aria-hidden>
              <div className="skeleton h-14 rounded-md" />
              <div className="skeleton h-14 rounded-md" />
            </div>
          ) : prs.isError ? (
            <ErrorRow message={prs.error instanceof Error ? prs.error.message : "Failed to load PRs"} />
          ) : prs.data && prs.data.length > 0 ? (
            <ul className="divide-line-soft divide-y">
              {prs.data.map((pr) => (
                <li key={pr.id} className="flex min-w-0 items-start gap-3 py-3 first:pt-0 last:pb-0">
                  <GitPullRequest className="text-good mt-0.5 size-4 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <a
                        href={pr.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-ink hover:text-accent inline-flex min-w-0 items-center gap-1 font-medium wrap-break-word"
                      >
                        <span className="min-w-0 wrap-break-word">{pr.title}</span>
                        <ExternalLink className="size-3 shrink-0" />
                      </a>
                      {pr.draft ? <StatusPill>draft</StatusPill> : null}
                    </div>
                    <p className="text-faint mt-1 font-mono text-xs">
                      #{pr.number} · {pr.author} · {pr.headRef} → {pr.baseRef}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted text-sm">No open pull requests on this repository.</p>
          )}
        </SectionPanel>
      ) : null}

      <WorkflowGenerator baseBranch={selectedRepo?.defaultBranch ?? "main"} />
    </div>
  );
}

const CADENCE_LABEL: Record<"daily" | "weekly" | "on-push", string> = {
  daily: "Daily (nightly)",
  weekly: "Weekly (Mondays)",
  "on-push": "On every push",
};

function WorkflowGenerator({ baseBranch }: { baseBranch: string }) {
  const [cadence, setCadence] = useState<"daily" | "weekly" | "on-push">("daily");
  const [analyzeDir, setAnalyzeDir] = useState("./src");
  const [runUrls, setRunUrls] = useState("");
  const [copied, setCopied] = useState(false);

  const yaml = useMemo(
    () => buildDevLensWorkflow({ cadence, analyzeDir, runUrls: runUrls.split("\n"), baseBranch }),
    [cadence, analyzeDir, runUrls, baseBranch],
  );

  async function copy() {
    try {
      await navigator.clipboard.writeText(yaml);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard blocked — no-op
    }
  }

  return (
    <SectionPanel title="Snapshot workflow" eyebrow="Generate · commit to .github/workflows/">
      <div className="space-y-4">
        <p className="text-muted text-sm leading-6">
          Runs <code className="text-ink font-mono text-xs">cli analyze</code> (always) and{" "}
          <code className="text-ink font-mono text-xs">cli run</code> (if you add URLs), then commits{" "}
          <code className="text-ink font-mono text-xs">.devlens/history/*.json</code> back. The dashboard repo
          picker reads it — no DevLens server. Save as{" "}
          <code className="text-ink font-mono text-xs">.github/workflows/devlens-snapshot.yml</code>.
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-ink text-sm font-medium" htmlFor="cadence">
              Cadence
            </label>
            <Select value={cadence} onValueChange={(v) => setCadence(v as typeof cadence)}>
              <SelectTrigger id="cadence" className="h-10 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(CADENCE_LABEL) as (keyof typeof CADENCE_LABEL)[]).map((c) => (
                  <SelectItem key={c} value={c}>
                    {CADENCE_LABEL[c]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <label className="text-ink text-sm font-medium" htmlFor="analyze-dir">
              Analyze directory
            </label>
            <Input
              id="analyze-dir"
              value={analyzeDir}
              onChange={(e) => setAnalyzeDir(e.target.value)}
              spellCheck={false}
              placeholder="./src"
              className="h-10 font-mono text-xs"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="run-urls" className="text-ink text-sm font-medium">
            Runtime audit URLs <span className="text-faint font-normal">— optional, one per line</span>
          </label>
          <Textarea
            id="run-urls"
            value={runUrls}
            onChange={(e) => setRunUrls(e.target.value)}
            rows={2}
            spellCheck={false}
            placeholder={"https://your-app.vercel.app\nhttps://your-app.vercel.app/pricing"}
            className="font-mono text-xs"
          />
          <p className="text-faint text-xs">
            Leave blank for static analysis only (faster, no browser). Add deployed URLs to also capture
            coverage / a11y / heap into the Automated-pipeline panel.
          </p>
        </div>

        <div className="border-line min-w-0 overflow-hidden rounded-lg border">
          <div className="border-line bg-surface flex items-center justify-between border-b px-3 py-2">
            <span className="text-faint font-mono text-[11px]">.github/workflows/devlens-snapshot.yml</span>
            <button
              type="button"
              onClick={copy}
              className="text-muted hover:text-ink inline-flex items-center gap-1.5 font-mono text-[11px] transition-colors"
            >
              {copied ? <Check className="text-good size-3.5" /> : <Copy className="size-3.5" />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <pre className="min-w-0 overflow-x-auto bg-(--code-bg) p-4 font-mono text-xs leading-6 text-(--code-fg)">
            <code>{yaml}</code>
          </pre>
        </div>

        <p className="text-faint text-xs leading-5">
          Prerequisite: a <code className="font-mono">cli</code> npm script wired to the DevLens CLI via{" "}
          <code className="font-mono">tsx</code> (as in this monorepo) — the package bin is TypeScript, so
          plain <code className="font-mono">node</code> can&apos;t run it yet. The{" "}
          <code className="font-mono">contents: write</code> permission lets the bot commit the ledger back.
        </p>
      </div>
    </SectionPanel>
  );
}

function ErrorRow({ message }: { message: string }) {
  return (
    <div className="border-bad/30 bg-bad/10 text-bad flex items-center gap-2 rounded-lg border p-3 text-sm font-medium">
      <RefreshCw className="size-4 shrink-0" />
      <span className="min-w-0">{message}</span>
    </div>
  );
}
