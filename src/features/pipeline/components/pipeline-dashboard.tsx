"use client";

import { useMemo, useState } from "react";
import { Check, Copy, ExternalLink, GitPullRequest, RefreshCw } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { KeysRequired } from "@/src/components/dashboard/keys-required";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { StatusPill } from "@/src/components/dashboard/status-pill";
import { useKeysStore } from "@/src/features/settings/store";
import { useRepos, usePullRequests } from "../hooks/use-github";
import { buildAuditWorkflow, buildLighthouseConfig } from "../workflow";

export function PipelineDashboard() {
  const hasToken = useKeysStore((s) => s.githubToken.trim().length > 0);

  if (!hasToken) {
    return (
      <div className="mx-auto w-full max-w-3xl min-w-0">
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
    <div className="mx-auto w-full max-w-4xl min-w-0 space-y-4 sm:space-y-6">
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
                        className="text-ink hover:text-accent inline-flex min-w-0 items-center gap-1 font-medium break-words"
                      >
                        <span className="min-w-0 break-words">{pr.title}</span>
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

function WorkflowGenerator({ baseBranch }: { baseBranch: string }) {
  const [urls, setUrls] = useState("");
  const [formFactor, setFormFactor] = useState<"mobile" | "desktop">("mobile");
  const [copied, setCopied] = useState(false);

  const yaml = useMemo(
    () => buildAuditWorkflow({ urls: urls.split("\n"), formFactor, baseBranch }),
    [urls, formFactor, baseBranch],
  );
  const config = buildLighthouseConfig(formFactor);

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
    <SectionPanel title="CI Workflow" eyebrow="Audit every PR — copy into your repo">
      <div className="space-y-4">
        <p className="text-muted text-sm leading-6">
          Generate a GitHub Actions workflow that runs Lighthouse on each pull request (via
          <span className="text-ink font-mono"> treosh/lighthouse-ci-action</span>) and uploads a public
          report. Commit it to
          <span className="text-ink font-mono"> .github/workflows/devlens-audit.yml</span>.
        </p>

        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_160px]">
          <div className="space-y-1.5">
            <label htmlFor="audit-urls" className="text-ink text-sm font-medium">
              URLs to audit (one per line)
            </label>
            <Textarea
              id="audit-urls"
              value={urls}
              onChange={(e) => setUrls(e.target.value)}
              rows={3}
              spellCheck={false}
              placeholder={"https://your-preview-url.vercel.app\nhttps://your-preview-url.vercel.app/pricing"}
              className="font-mono text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-ink text-sm font-medium" htmlFor="form-factor">
              Form factor
            </label>
            <Select value={formFactor} onValueChange={(v) => setFormFactor(v as "mobile" | "desktop")}>
              <SelectTrigger id="form-factor" className="h-10 w-full capitalize">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="mobile">Mobile</SelectItem>
                <SelectItem value="desktop">Desktop</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="border-line min-w-0 overflow-hidden rounded-lg border">
          <div className="border-line bg-surface flex items-center justify-between border-b px-3 py-2">
            <span className="text-faint font-mono text-[11px]">.github/workflows/devlens-audit.yml</span>
            <button
              type="button"
              onClick={copy}
              className="text-muted hover:text-ink inline-flex items-center gap-1.5 font-mono text-[11px] transition-colors"
            >
              {copied ? <Check className="text-good size-3.5" /> : <Copy className="size-3.5" />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <pre className="min-w-0 overflow-x-auto bg-[var(--code-bg)] p-4 font-mono text-xs leading-6 text-[var(--code-fg)]">
            <code>{yaml}</code>
          </pre>
        </div>

        {config ? (
          <div className="border-line min-w-0 overflow-hidden rounded-lg border">
            <div className="border-line bg-surface border-b px-3 py-2">
              <span className="text-faint font-mono text-[11px]">lighthouserc.json</span>
            </div>
            <pre className="min-w-0 overflow-x-auto bg-[var(--code-bg)] p-4 font-mono text-xs leading-6 text-[var(--code-fg)]">
              <code>{config}</code>
            </pre>
          </div>
        ) : null}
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
