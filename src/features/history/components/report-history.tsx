"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { StatusPill } from "@/src/components/dashboard/status-pill";
import { useAuditStore } from "@/src/features/audit/store";
import { usePersona } from "@/src/features/settings/persona-store";
import { ReportExport } from "@/src/lib/report-export";
import { type ArchiveEntry, type ReportKind, useReportArchive } from "../archive";

const KIND_LABEL: Record<ReportKind, string> = {
  audit: "Audit",
  "ai-analysis": "AI analysis",
  architecture: "Architecture",
  "system-design": "System design",
  "code-review": "Code review",
  bundle: "Bundle",
  memory: "Memory",
  runtime: "Runtime",
  deps: "Dependencies",
  security: "Security",
  css: "CSS",
};

function formatWhen(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function slug(s: string): string {
  return s.replace(/[^a-z0-9]+/gi, "-").slice(0, 40) || "report";
}

function EntryCard({ entry }: { entry: ArchiveEntry }) {
  const remove = useReportArchive((s) => s.remove);
  const setUrl = useAuditStore((s) => s.setUrl);
  const setStrategy = useAuditStore((s) => s.setStrategy);
  const requestRun = useAuditStore((s) => s.requestRun);
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const isAudit = entry.kind === "audit" && !!entry.meta?.url;
  const auditStrategy = (entry.meta?.strategy === "desktop" ? "desktop" : "mobile") as "mobile" | "desktop";

  return (
    <li className="border-line min-w-0 rounded-md border p-3">
      <div className="min-w-0">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <StatusPill>{KIND_LABEL[entry.kind]}</StatusPill>
          <p className="text-ink min-w-0 truncate text-sm font-semibold">{entry.title}</p>
        </div>
        <p className="text-faint mt-1 text-xs">
          {entry.subtitle ? `${entry.subtitle} · ` : ""}
          {formatWhen(entry.createdAt)}
        </p>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        {isAudit ? (
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setUrl(entry.meta!.url);
                setStrategy(auditStrategy);
                router.push("/audit");
              }}
            >
              View
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                requestRun(entry.meta!.url, auditStrategy);
                router.push("/audit");
              }}
            >
              Re-run
            </Button>
          </>
        ) : null}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="text-muted hover:text-ink inline-flex items-center gap-1 text-xs font-medium"
        >
          <ChevronDown className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
          {open ? "Hide" : "Preview"}
        </button>
        <ReportExport markdown={entry.markdown} filename={`devlens-${entry.kind}-${slug(entry.title)}.md`} />
        <Button
          variant="outline"
          size="sm"
          className="border-bad/30 text-bad hover:bg-bad/10 ml-auto"
          onClick={() => remove(entry.id)}
        >
          Delete
        </Button>
      </div>

      {open ? (
        <pre className="mt-2 max-h-80 min-w-0 overflow-auto rounded-md bg-(--code-bg) p-3 font-mono text-xs leading-6 text-(--code-fg)">
          <code>{entry.markdown}</code>
        </pre>
      ) : null}
    </li>
  );
}

export function ReportHistory() {
  const allEntries = useReportArchive((s) => s.entries);
  const clear = useReportArchive((s) => s.clear);
  const persona = usePersona(); // hydration-safe — see usePersona
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<ReportKind | "all">("all");

  // Pulse only runs page-health checks — keep engineer artifacts (deps, css,
  // runtime, security, code-review, architecture, memory…) out of their history.
  const entries = useMemo(
    () => (persona === "pulse" ? allEntries.filter((e) => e.kind === "audit") : allEntries),
    [allEntries, persona],
  );

  const kindsPresent = useMemo(
    () => Array.from(new Set(entries.map((e) => e.kind))) as ReportKind[],
    [entries],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter(
      (e) => (kind === "all" || e.kind === kind) && (!q || e.title.toLowerCase().includes(q)),
    );
  }, [entries, query, kind]);

  return (
    <div id="reports" className="scroll-mt-24">
      <SectionPanel title="All reports" eyebrow="Everything you have generated, saved locally">
        {entries.length === 0 ? (
          <p className="text-muted text-sm leading-6">
            No saved reports yet. Run any tool — audit, AI analysis, architecture, system design, code review,
            bundle, or memory — and it’s archived here automatically.
          </p>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by title"
                aria-label="Search reports"
                className="min-w-40 flex-1"
              />
              <Button variant="outline" size="sm" className="shrink-0" onClick={clear}>
                Clear all
              </Button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setKind("all")}
                className={`rounded-full px-2.5 py-1 font-mono text-[11px] ${kind === "all" ? "bg-fill text-ink" : "text-muted hover:bg-fill/60"}`}
              >
                All ({entries.length})
              </button>
              {kindsPresent.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKind(k)}
                  className={`rounded-full px-2.5 py-1 font-mono text-[11px] ${kind === k ? "bg-fill text-ink" : "text-muted hover:bg-fill/60"}`}
                >
                  {KIND_LABEL[k]} ({entries.filter((e) => e.kind === k).length})
                </button>
              ))}
            </div>

            {filtered.length === 0 ? (
              <p className="text-faint text-sm">No reports match.</p>
            ) : (
              <ul className="space-y-2">
                {filtered.map((entry) => (
                  <EntryCard key={entry.id} entry={entry} />
                ))}
              </ul>
            )}
          </div>
        )}
      </SectionPanel>
    </div>
  );
}
