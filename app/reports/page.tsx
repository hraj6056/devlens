import type { Metadata } from "next";
import { AppShell } from "@/src/components/dashboard/app-shell";
import { PageContainer } from "@/src/components/dashboard/page-container";
import { ReportHistory } from "@/src/features/history/components/report-history";

export const metadata: Metadata = {
  title: "Reports · DevLens",
  description: "Local history of every generated report — audits, AI, architecture, reviews, and more.",
};

export default function ReportsPage() {
  return (
    <AppShell title="Report History" eyebrow="Saved locally">
      <PageContainer>
        <ReportHistory />
      </PageContainer>
    </AppShell>
  );
}
