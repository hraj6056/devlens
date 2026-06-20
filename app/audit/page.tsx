import type { Metadata } from "next";
import { AppShell } from "@/src/components/dashboard/app-shell";
import { AiAnalysisPanel } from "@/src/features/ai/components/ai-analysis-panel";
import { AuditWorkspace } from "@/src/features/audit/components/audit-workspace";
import { RuntimeScan } from "@/src/features/runtime/components/runtime-scan";

export const metadata: Metadata = {
  title: "Audit · DevLens",
  description: "Run a PageSpeed audit with AI analysis, render-blocking diagnostics, and field data.",
};

export default function AuditPage() {
  return (
    <AppShell title="Audit" eyebrow="Run an audit">
      <main id="audit" className="scroll-mt-24 overflow-x-hidden px-4 py-5 sm:px-6 sm:py-6 lg:px-10">
        <div className="mx-auto w-full max-w-6xl min-w-0 space-y-4 sm:space-y-6">
          <section className="grid min-w-0 items-start gap-4 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(300px,360px)]">
            <AuditWorkspace />

            <div className="min-w-0">
              <AiAnalysisPanel />
            </div>
          </section>

          <RuntimeScan />
        </div>
      </main>
    </AppShell>
  );
}
