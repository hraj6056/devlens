"use client";

import { useEffect, useState } from "react";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { StatusPill } from "@/src/components/dashboard/status-pill";
import { useAuditStore } from "@/src/features/audit/store";
import { useArchiveReport } from "@/src/features/history/archive";
import { ReportExport } from "@/src/lib/report-export";
import { useCachedResult, useToolCache } from "@/src/lib/tool-cache";
import { securityToMarkdown } from "../markdown";
import { useObservatory, type SecurityReport } from "../use-preflight";

function gradeTone(grade: string): "good" | "warn" | "neutral" {
  const g = grade[0]?.toUpperCase();
  if (g === "A" || g === "B") return "good";
  if (g === "F" || g === "E" || g === "D") return "warn";
  return "neutral";
}

const GRADE_TEXT: Record<"good" | "warn" | "neutral", string> = {
  good: "text-good",
  warn: "text-bad",
  neutral: "text-ink",
};

export function SecurityScan() {
  const target = useAuditStore((s) => s.url);
  const [url, setUrl] = useState("");
  const obs = useObservatory();
  const cached = useCachedResult<SecurityReport>("security", target);
  const r = obs.data ?? cached;
  const effective = url.trim() || target;

  useEffect(() => {
    if (obs.data) useToolCache.getState().save(`security:${target}`, obs.data);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [obs.data]);

  useArchiveReport(
    r
      ? {
          id: `security:${r.host}`,
          kind: "security",
          title: r.host,
          subtitle: `grade ${r.grade} · score ${r.score}`,
          markdown: securityToMarkdown(r),
        }
      : null,
  );

  return (
    <SectionPanel title="Security Headers" eyebrow="Mozilla Observatory · grade">
      <div className="space-y-4">
        <p className="text-muted text-sm leading-6">
          Grades a host’s HTTP security headers + TLS via the free Mozilla Observatory. A quick pre-flight
          before (or alongside) a performance audit.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder={target || "https://example.com"}
            className="h-10"
            inputMode="url"
          />
          <Button
            onClick={() => obs.mutate(effective)}
            disabled={obs.isPending || effective.trim().length < 3}
            className="h-10 shrink-0"
          >
            <ShieldAlert className="size-4" />
            {obs.isPending ? "Scanning…" : "Scan"}
          </Button>
        </div>

        {obs.isError ? (
          <div className="border-bad/30 bg-bad/10 text-bad rounded-lg border p-3 text-sm font-medium">
            {obs.error.message}
          </div>
        ) : null}

        {r ? (
          <ReportExport markdown={securityToMarkdown(r)} filename={`devlens-security-${r.host}.md`} />
        ) : null}

        {r ? (
          <div className="flex flex-wrap items-center gap-4">
            <div
              className="grid size-20 shrink-0 place-items-center rounded-full"
              aria-label={`Grade ${r.grade}`}
            >
              <span className={`font-display text-4xl font-bold ${GRADE_TEXT[gradeTone(r.grade)]}`}>
                {r.grade}
              </span>
            </div>
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <StatusPill tone={gradeTone(r.grade)}>score {r.score}</StatusPill>
                <span className="text-faint font-mono text-xs">
                  {r.passed}/{r.total} tests passed · {r.failed} failed
                </span>
              </div>
              <a
                href={r.detailsUrl}
                target="_blank"
                rel="noreferrer"
                className="text-accent text-xs hover:underline"
              >
                Full Observatory report →
              </a>
            </div>
          </div>
        ) : null}
      </div>
    </SectionPanel>
  );
}
