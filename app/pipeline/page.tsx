import type { Metadata } from "next";
import { AppShell } from "@/src/components/dashboard/app-shell";
import { PipelineDashboard } from "@/src/features/pipeline/components/pipeline-dashboard";

export const metadata: Metadata = {
  title: "GitHub Pipeline · DevLens",
  description: "Connect a repo, see open PRs, and generate a Lighthouse CI workflow for every pull request.",
};

export default function PipelinePage() {
  return (
    <AppShell title="GitHub Pipeline" eyebrow="Continuous auditing">
      <main className="overflow-x-hidden px-4 py-5 sm:px-6 sm:py-6 lg:px-10">
        <PipelineDashboard />
      </main>
    </AppShell>
  );
}
