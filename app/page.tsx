import { AppShell } from "@/src/components/dashboard/app-shell";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { AiAnalysisPanel } from "@/src/features/ai/components/ai-analysis-panel";
import { AuditWorkspace } from "@/src/features/audit/components/audit-workspace";
import { ReportHistory } from "@/src/features/history/components/report-history";

export default function Home() {
  return (
    <AppShell>
      <main id="dashboard" className="scroll-mt-24 overflow-x-hidden px-3 py-4 sm:px-6 sm:py-6 lg:px-8">
        <section
          id="audit"
          className="mx-auto grid w-full max-w-7xl min-w-0 scroll-mt-24 gap-4 sm:gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(280px,360px)]"
        >
          <AuditWorkspace />

          <div className="min-w-0 space-y-4 sm:space-y-6">
            <AiAnalysisPanel />

            <ReportHistory />

            <div id="settings" className="scroll-mt-24">
              <SectionPanel title="Settings" eyebrow="Environment">
                <div className="space-y-2 text-sm leading-6 text-slate-600">
                  <p>
                    Audits use Google PageSpeed and AI analysis uses Gemini. Without API keys, both return
                    representative stub data.
                  </p>
                  <p className="text-slate-500">
                    Add <code className="font-mono text-xs">GOOGLE_PAGESPEED_API_KEY</code> and{" "}
                    <code className="font-mono text-xs">GEMINI_API_KEY</code> to{" "}
                    <code className="font-mono text-xs">.env.local</code> for live results.
                  </p>
                </div>
              </SectionPanel>
            </div>
          </div>
        </section>
      </main>
    </AppShell>
  );
}
