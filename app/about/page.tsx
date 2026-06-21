import type { Metadata } from "next";
import { AppShell } from "@/src/components/dashboard/app-shell";
import { PageContainer } from "@/src/components/dashboard/page-container";
import { SectionPanel } from "@/src/components/dashboard/section-panel";

export const metadata: Metadata = {
  title: "About · DevLens",
  description: "What DevLens is and how it works.",
};

export default function AboutPage() {
  return (
    <AppShell title="About" eyebrow="Platform">
      <PageContainer>
        <SectionPanel title="DevLens" eyebrow="Frontend intelligence platform">
          <div className="text-muted space-y-3 text-sm leading-6">
            <p>
              DevLens is a frontend intelligence platform: website audits, AI analysis, architecture and
              system-design generation, React code review, bundle analysis, memory profiling, and a GitHub
              pipeline — built feature-first on Next.js.
            </p>
            <p>
              Almost everything runs <strong className="text-ink">in your browser</strong> with your own keys
              (bring-your-own-key): audits use Google PageSpeed, AI features use Gemini, and they’re called
              directly from the browser — keys never touch our servers. The one exception is live heap capture
              and the runtime scan, which run headless Chrome in a single serverless function.
            </p>
            <p>
              Every report can be copied or downloaded as agent-ready Markdown and is saved to local history.
            </p>
          </div>
        </SectionPanel>
      </PageContainer>
    </AppShell>
  );
}
