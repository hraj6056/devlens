"use client";

import { useState } from "react";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";
import { AiAnalysisPanel } from "@/src/features/ai/components/ai-analysis-panel";
import { CssAnalysis } from "@/src/features/preflight/components/css-analysis";
import { SecurityScan } from "@/src/features/preflight/components/security-scan";
import { RuntimeScan } from "@/src/features/runtime/components/runtime-scan";
import { RunHistoryPanel } from "@/src/features/history-sync/components/run-history-panel";
import { ArchitectureInsights } from "./architecture-insights";
import { AuditTrigger } from "./audit-trigger";
import { AuditWorkspace } from "./audit-workspace";
import { HeatMap } from "./heat-map";

const TABS = [
  { value: "lighthouse", label: "Lighthouse" },
  { value: "ai", label: "AI Analysis" },
  { value: "runtime", label: "Runtime" },
  { value: "security", label: "Security" },
  { value: "css", label: "CSS" },
  { value: "architecture", label: "Architecture" },
  { value: "heatmap", label: "Heat map" },
  { value: "pipeline", label: "Pipeline" },
] as const;

type TabValue = (typeof TABS)[number]["value"];

function initialTab(): TabValue {
  if (typeof window === "undefined") return "lighthouse";
  const t = new URLSearchParams(window.location.search).get("tab");
  return TABS.some((x) => x.value === t) ? (t as TabValue) : "lighthouse";
}

/**
 * Audit workspace as three equal, full-width tabs (Lighthouse / AI / Runtime)
 * so no capability is cramped. Active tab persists in `?tab=` (refresh/share-safe)
 * via history.replaceState — no Suspense boundary needed.
 */
export function AuditTabs() {
  const [tab, setTab] = useState<TabValue>(initialTab);

  function select(next: string) {
    setTab(next as TabValue);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", next);
    window.history.replaceState(null, "", url);
  }

  return (
    <Tabs value={tab} onValueChange={(v) => select(v as string)}>
      <TabsList>
        {TABS.map((t) => (
          <TabsTab key={t.value} value={t.value}>
            {t.label}
          </TabsTab>
        ))}
      </TabsList>

      <TabsPanel value="lighthouse">
        <AuditWorkspace />
      </TabsPanel>
      <TabsPanel value="ai">
        <AiAnalysisPanel />
      </TabsPanel>
      <TabsPanel value="runtime">
        <RuntimeScan />
      </TabsPanel>
      <TabsPanel value="security">
        <SecurityScan />
      </TabsPanel>
      <TabsPanel value="css">
        <CssAnalysis />
      </TabsPanel>
      <TabsPanel value="architecture">
        <ArchitectureInsights />
      </TabsPanel>
      <TabsPanel value="heatmap">
        <HeatMap />
      </TabsPanel>
      <TabsPanel value="pipeline">
        <div className="space-y-4 sm:space-y-6">
          <AuditTrigger />
          <RunHistoryPanel />
        </div>
      </TabsPanel>
    </Tabs>
  );
}
