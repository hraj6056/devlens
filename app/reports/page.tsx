import type { Metadata } from "next";
import { AppShell } from "@/src/components/dashboard/app-shell";
import { ReportHistory } from "@/src/features/history/components/report-history";

export const metadata: Metadata = {
  title: "Reports · PerfLens AI",
  description: "Saved audit history — search, view, re-run, and delete past audits.",
};

export default function ReportsPage() {
  return (
    <AppShell title="Report History" eyebrow="Saved audits">
      <main className="overflow-x-hidden px-4 py-5 sm:px-6 sm:py-6 lg:px-10">
        <div className="mx-auto w-full max-w-3xl">
          <ReportHistory />
        </div>
      </main>
    </AppShell>
  );
}
