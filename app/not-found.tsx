import type { Metadata } from "next";
import { Compass } from "lucide-react";
import { AppShell } from "@/src/components/dashboard/app-shell";
import { EmptyState } from "@/src/components/dashboard/empty-state";
import { PageContainer } from "@/src/components/dashboard/page-container";

export const metadata: Metadata = {
  title: "Page not found · DevLens",
  description: "That route doesn’t exist. Head back to the dashboard.",
};

/** Branded 404 — rendered inside the full app shell so the sidebar nav is right there for
 *  recovery, plus an explicit Home CTA. Replaces Next's default unbranded not-found. */
export default function NotFound() {
  return (
    <AppShell title="Not found" eyebrow="404">
      <PageContainer>
        <EmptyState
          icon={Compass}
          title="This page doesn’t exist"
          description="The URL you followed is broken or the page has moved. Use the navigation on the left, or head back to the dashboard."
          action={{ label: "Back to dashboard", href: "/" }}
        />
      </PageContainer>
    </AppShell>
  );
}
