import type { Metadata } from "next";
import { AppShell } from "@/src/components/dashboard/app-shell";
import { BundleAnalyzer } from "@/src/features/bundle/components/bundle-analyzer";
import { DepScan } from "@/src/features/deps/components/dep-scan";

export const metadata: Metadata = {
  title: "Bundle Analyzer · DevLens",
  description: "Analyze a webpack stats.json and scan dependencies for known vulnerabilities (OSV.dev).",
};

export default function BundlePage() {
  return (
    <AppShell title="Bundle Analyzer" eyebrow="Build insights">
      <main className="overflow-x-hidden px-3 py-4 sm:px-6 sm:py-6 lg:px-8">
        <div className="mx-auto w-full max-w-4xl min-w-0 space-y-4 sm:space-y-6">
          <BundleAnalyzer />
          <DepScan />
        </div>
      </main>
    </AppShell>
  );
}
