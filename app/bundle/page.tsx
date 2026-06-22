import type { Metadata } from "next";
import { AppShell } from "@/src/components/dashboard/app-shell";
import { PageContainer } from "@/src/components/dashboard/page-container";
import { BundleSurface } from "@/src/features/bundle/components/bundle-surface";

export const metadata: Metadata = {
  title: "Bundle Analyzer · DevLens",
  description: "Analyze a stats.json, scan dependencies (OSV + size), and resolve source maps.",
};

export default function BundlePage() {
  return (
    <AppShell title="Bundle Analyzer" eyebrow="Build insights">
      <PageContainer>
        <BundleSurface />
      </PageContainer>
    </AppShell>
  );
}
