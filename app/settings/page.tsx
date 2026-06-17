import type { Metadata } from "next";
import { AppShell } from "@/src/components/dashboard/app-shell";
import { SectionPanel } from "@/src/components/dashboard/section-panel";

export const metadata: Metadata = {
  title: "Settings · PerfLens AI",
  description: "Environment and API configuration for PerfLens AI.",
};

export default function SettingsPage() {
  return (
    <AppShell title="Settings" eyebrow="Environment">
      <main className="overflow-x-hidden px-4 py-5 sm:px-6 sm:py-6 lg:px-10">
        <div className="mx-auto w-full max-w-3xl space-y-4 sm:space-y-6">
          <SectionPanel title="API Keys" eyebrow="Engines">
            <div className="text-muted space-y-3 text-sm leading-6">
              <p>
                Audits use the Google PageSpeed Insights API and AI features use Gemini. Without keys, both
                fall back to representative stub data.
              </p>
              <ul className="space-y-2">
                {[
                  { key: "GOOGLE_PAGESPEED_API_KEY", use: "Website audits" },
                  { key: "GEMINI_API_KEY", use: "AI analysis, architecture, system design, review" },
                ].map((row) => (
                  <li key={row.key} className="tile flex flex-wrap items-center justify-between gap-2 p-3">
                    <code className="text-accent font-mono text-xs">{row.key}</code>
                    <span className="text-faint text-xs">{row.use}</span>
                  </li>
                ))}
              </ul>
              <p className="text-faint">
                Add them to <code className="text-ink font-mono text-xs">.env.local</code> and restart the dev
                server for live results.
              </p>
            </div>
          </SectionPanel>

          <SectionPanel title="About" eyebrow="Platform">
            <p className="text-muted text-sm leading-6">
              PerfLens AI is a frontend intelligence platform: audits, AI analysis, architecture and
              system-design generation, React review, and bundle analysis — built feature-first on Next.js.
            </p>
          </SectionPanel>
        </div>
      </main>
    </AppShell>
  );
}
