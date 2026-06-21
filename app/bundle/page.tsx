import type { Metadata } from "next";
import { AppShell } from "@/src/components/dashboard/app-shell";
import { PageContainer } from "@/src/components/dashboard/page-container";
import { BundleAnalyzer } from "@/src/features/bundle/components/bundle-analyzer";
import { DepScan } from "@/src/features/deps/components/dep-scan";

export const metadata: Metadata = {
  title: "Bundle Analyzer · DevLens",
  description: "Analyze a webpack stats.json and scan dependencies for known vulnerabilities (OSV.dev).",
};

export default function BundlePage() {
  return (
    <AppShell title="Bundle Analyzer" eyebrow="Build insights">
      <PageContainer>
        <BundleAnalyzer />
        <DepScan />
      </PageContainer>
    </AppShell>
  );
}
