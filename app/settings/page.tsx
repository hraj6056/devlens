import type { Metadata } from "next";
import { AppShell } from "@/src/components/dashboard/app-shell";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { ApiKeysForm } from "@/src/features/settings/components/api-keys-form";
import { ResetLocalData } from "@/src/features/settings/components/reset-local-data";
import { UsagePanel } from "@/src/features/settings/components/usage-panel";

export const metadata: Metadata = {
  title: "Settings · DevLens",
  description: "Bring-your-own-key configuration for DevLens.",
};

export default function SettingsPage() {
  return (
    <AppShell title="Settings" eyebrow="Configuration">
      <main className="overflow-x-hidden px-4 py-5 sm:px-6 sm:py-6 lg:px-10">
        <div className="mx-auto w-full max-w-3xl space-y-4 sm:space-y-6">
          <ApiKeysForm />

          <UsagePanel />

          <ResetLocalData />

          <SectionPanel title="About" eyebrow="Platform">
            <p className="text-muted text-sm leading-6">
              DevLens is a frontend intelligence platform: audits, AI analysis, architecture and system-design
              generation, React review, and bundle analysis — built feature-first on Next.js. Audits use
              Google PageSpeed; AI features use Gemini, both called directly from your browser with your own
              keys.
            </p>
          </SectionPanel>
        </div>
      </main>
    </AppShell>
  );
}
