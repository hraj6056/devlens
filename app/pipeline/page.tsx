import type { Metadata } from "next";
import { GitPullRequest } from "lucide-react";
import { AppShell } from "@/src/components/dashboard/app-shell";
import { SectionPanel } from "@/src/components/dashboard/section-panel";

export const metadata: Metadata = {
  title: "GitHub Pipeline · DevLens",
  description: "Run DevLens audits automatically on every pull request.",
};

export default function PipelinePage() {
  return (
    <AppShell title="GitHub Pipeline" eyebrow="Continuous auditing">
      <main className="overflow-x-hidden px-4 py-5 sm:px-6 sm:py-6 lg:px-10">
        <div className="mx-auto w-full max-w-3xl">
          <SectionPanel title="Connect a repository" eyebrow="Coming soon">
            <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
              <div className="border-line-soft bg-fill grid size-12 place-items-center rounded-2xl border">
                <GitPullRequest className="text-ink size-6" strokeWidth={1.6} />
              </div>
              <h3 className="font-display text-ink mt-4 text-lg font-semibold">Audit every pull request</h3>
              <p className="text-muted mt-1.5 max-w-md text-sm leading-6">
                Connect a GitHub repository to run DevLens audits on each PR — performance, accessibility,
                SEO, and bundle deltas posted as a check. This integration is on the roadmap.
              </p>
              <span className="border-line bg-fill text-muted mt-4 inline-flex items-center rounded-full border px-3 py-1 font-mono text-xs">
                Planned
              </span>
            </div>
          </SectionPanel>
        </div>
      </main>
    </AppShell>
  );
}
