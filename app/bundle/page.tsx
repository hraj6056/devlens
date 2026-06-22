import type { Metadata } from "next";
import { AppShell } from "@/src/components/dashboard/app-shell";
import { EngineerOnly } from "@/src/components/dashboard/engineer-only";
import { PageContainer } from "@/src/components/dashboard/page-container";
import { BundleTabs } from "@/src/features/bundle/components/bundle-tabs";

export const metadata: Metadata = {
  title: "Bundle Analyzer · DevLens",
  description: "Analyze a stats.json, scan dependencies (OSV + size), and resolve source maps.",
};

export default function BundlePage() {
  return (
    <AppShell title="Bundle Analyzer" eyebrow="Build insights">
      <PageContainer>
        <EngineerOnly>
          <BundleTabs />
        </EngineerOnly>
      </PageContainer>
    </AppShell>
  );
}
