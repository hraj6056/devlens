"use client";

import Link from "next/link";
import { Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { useHistoryStore } from "@/src/features/history/store";
import { useKeysStore } from "@/src/features/settings/store";
import { SAMPLE_REPORTS } from "../samples";
import { useAuditStore } from "../store";
import type { AuditReport } from "../types";

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function Onboarding() {
  const addToHistory = useHistoryStore((state) => state.add);
  const setUrl = useAuditStore((state) => state.setUrl);
  const setStrategy = useAuditStore((state) => state.setStrategy);
  const hasKeys = useKeysStore((s) => s.pagespeedKey.trim().length > 0 && s.geminiKey.trim().length > 0);

  function pick(report: AuditReport) {
    addToHistory(report); // surfaces via the derived report (url + strategy match)
    setUrl(report.url);
    setStrategy(report.strategy);
  }

  return (
    <SectionPanel title="Start here" eyebrow="One-click sample audit">
      <div className="space-y-4">
        <p className="text-muted text-sm leading-6">
          Audit any public website. Try a real cached sample — no API key needed:
        </p>
        <div className="flex flex-wrap gap-2">
          {SAMPLE_REPORTS.map((report) => (
            <Button key={report.url} variant="outline" size="sm" onClick={() => pick(report)}>
              <Zap className="text-primary size-3.5" />
              {hostOf(report.url)}
            </Button>
          ))}
        </div>
        {!hasKeys ? (
          <p className="text-faint text-xs leading-6">
            To audit your own URL and run AI analysis, add your keys in{" "}
            <Link href="/settings" className="text-primary underline underline-offset-2">
              Settings
            </Link>
            .
          </p>
        ) : null}
      </div>
    </SectionPanel>
  );
}
