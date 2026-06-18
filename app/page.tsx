import { AppShell } from "@/src/components/dashboard/app-shell";
import { AiAnalysisPanel } from "@/src/features/ai/components/ai-analysis-panel";
import { AuditWorkspace } from "@/src/features/audit/components/audit-workspace";

export default function Home() {
  return (
    <AppShell>
      <main id="dashboard" className="scroll-mt-24 overflow-x-hidden px-4 py-5 sm:px-6 sm:py-6 lg:px-10">
        <section
          id="audit"
          className="mx-auto grid w-full max-w-6xl min-w-0 scroll-mt-24 items-start gap-4 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(300px,360px)]"
        >
          <AuditWorkspace />

          <div className="min-w-0 lg:sticky lg:top-24">
            <AiAnalysisPanel />
          </div>
        </section>
      </main>
    </AppShell>
  );
}
