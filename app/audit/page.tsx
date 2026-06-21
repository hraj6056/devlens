import type { Metadata } from "next";
import { AppShell } from "@/src/components/dashboard/app-shell";
import { PageContainer } from "@/src/components/dashboard/page-container";
import { AuditTabs } from "@/src/features/audit/components/audit-tabs";

export const metadata: Metadata = {
  title: "Audit · DevLens",
  description: "Run a PageSpeed audit with AI analysis, render-blocking diagnostics, and field data.",
};

export default function AuditPage() {
  return (
    <AppShell title="Audit" eyebrow="Run an audit">
      <PageContainer size="wide">
        <AuditTabs />
      </PageContainer>
    </AppShell>
  );
}
