import type { Metadata } from "next";
import { AppShell } from "@/src/components/dashboard/app-shell";
import { EngineerOnly } from "@/src/components/dashboard/engineer-only";
import { PageContainer } from "@/src/components/dashboard/page-container";
import { PipelineDashboard } from "@/src/features/pipeline/components/pipeline-dashboard";

export const metadata: Metadata = {
  title: "GitHub Pipeline · DevLens",
  description: "Connect a repo, see open PRs, and generate a Lighthouse CI workflow for every pull request.",
};

export default function PipelinePage() {
  return (
    <AppShell title="GitHub Pipeline" eyebrow="Continuous auditing">
      <PageContainer>
        <EngineerOnly>
          <PipelineDashboard />
        </EngineerOnly>
      </PageContainer>
    </AppShell>
  );
}
