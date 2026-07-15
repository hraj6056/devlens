import type { Metadata } from "next";
import { AppShell } from "@/src/components/dashboard/app-shell";
import { EngineerOnly } from "@/src/components/dashboard/engineer-only";
import { PageContainer } from "@/src/components/dashboard/page-container";
import { SystemDesignModes } from "@/src/features/system-design/components/system-design-modes";

export const metadata: Metadata = {
  title: "System Design · DevLens",
  description:
    "Generate a frontend system design, or turn an existing architecture diagram into an explorable, annotated graph with AI.",
};

export default function SystemDesignPage() {
  return (
    <AppShell title="System Design" eyebrow="Generate & visualize architecture">
      <PageContainer size="wide">
        <EngineerOnly>
          <SystemDesignModes />
        </EngineerOnly>
      </PageContainer>
    </AppShell>
  );
}
