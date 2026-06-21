import type { Metadata } from "next";
import { AppShell } from "@/src/components/dashboard/app-shell";
import { PageContainer } from "@/src/components/dashboard/page-container";
import { SystemDesignGenerator } from "@/src/features/system-design/components/system-design-generator";

export const metadata: Metadata = {
  title: "System Design · DevLens",
  description: "Generate a frontend system design with an architecture diagram from a product description.",
};

export default function SystemDesignPage() {
  return (
    <AppShell title="System Design" eyebrow="Design assistant">
      <PageContainer>
        <SystemDesignGenerator />
      </PageContainer>
    </AppShell>
  );
}
