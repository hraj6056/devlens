import type { Metadata } from "next";
import { AppShell } from "@/src/components/dashboard/app-shell";
import { BundleAnalyzer } from "@/src/features/bundle/components/bundle-analyzer";

export const metadata: Metadata = {
  title: "Bundle Analyzer · PerfLens AI",
  description: "Upload a webpack stats.json to find duplicate packages, large chunks, and optimization wins.",
};

export default function BundlePage() {
  return (
    <AppShell title="Bundle Analyzer" eyebrow="Build insights">
      <main className="overflow-x-hidden px-3 py-4 sm:px-6 sm:py-6 lg:px-8">
        <BundleAnalyzer />
      </main>
    </AppShell>
  );
}
