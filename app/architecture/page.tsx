import type { Metadata } from "next";
import { AppShell } from "@/src/components/dashboard/app-shell";
import { EngineerOnly } from "@/src/components/dashboard/engineer-only";
import { PageContainer } from "@/src/components/dashboard/page-container";
import { ArchitectureGenerator } from "@/src/features/architecture/components/architecture-generator";

export const metadata: Metadata = {
  title: "Dependency Graph · DevLens",
  description: "Map module dependencies to find bundle bloat and lazy-loading gaps that block interactivity.",
};

export default function ArchitecturePage() {
  return (
    <AppShell title="Dependency Graph" eyebrow="Bundle weight & code-splitting">
      <PageContainer>
        <EngineerOnly>
          <ArchitectureGenerator />
        </EngineerOnly>
      </PageContainer>
    </AppShell>
  );
}
