import type { Metadata } from "next";
import { AppShell } from "@/src/components/dashboard/app-shell";
import { PageContainer } from "@/src/components/dashboard/page-container";
import { AboutContent } from "@/src/features/about/about-content";

export const metadata: Metadata = {
  title: "About · DevLens",
  description: "What DevLens is, every page and section, how to use it, and the source repository.",
};

export default function AboutPage() {
  return (
    <AppShell title="About" eyebrow="Guide">
      <PageContainer>
        <AboutContent />
      </PageContainer>
    </AppShell>
  );
}
