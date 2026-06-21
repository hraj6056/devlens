import type { Metadata } from "next";
import { AppShell } from "@/src/components/dashboard/app-shell";
import { PageContainer } from "@/src/components/dashboard/page-container";
import { ArchitectureGenerator } from "@/src/features/architecture/components/architecture-generator";

export const metadata: Metadata = {
  title: "Architecture Generator · DevLens",
  description: "Turn a feature description into a feature-first frontend architecture plan.",
};

export default function ArchitecturePage() {
  return (
    <AppShell title="Architecture Generator" eyebrow="Design assistant">
      <PageContainer>
        <ArchitectureGenerator />
      </PageContainer>
    </AppShell>
  );
}
