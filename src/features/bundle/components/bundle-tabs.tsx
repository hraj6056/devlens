"use client";

import { useState } from "react";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";
import { DepScan } from "@/src/features/deps/components/dep-scan";
import { SourceMapLinker } from "@/src/features/sourcemap/components/source-map-linker";
import { BundleAnalyzer } from "./bundle-analyzer";

const TABS = [
  { value: "bundle", label: "Bundle" },
  { value: "deps", label: "Dependencies" },
  { value: "sourcemap", label: "Source Map" },
] as const;

type TabValue = (typeof TABS)[number]["value"];

function initialTab(): TabValue {
  if (typeof window === "undefined") return "bundle";
  const t = new URLSearchParams(window.location.search).get("tab");
  return TABS.some((x) => x.value === t) ? (t as TabValue) : "bundle";
}

/** Bundle workspace as tabs — bundle stats, dependency scan, and source-map linker. */
export function BundleTabs() {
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
      <TabsPanel value="bundle">
        <BundleAnalyzer />
      </TabsPanel>
      <TabsPanel value="deps">
        <DepScan />
      </TabsPanel>
      <TabsPanel value="sourcemap">
        <SourceMapLinker />
      </TabsPanel>
    </Tabs>
  );
}
