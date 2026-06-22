import type { Metadata } from "next";
import { AppShell } from "@/src/components/dashboard/app-shell";
import { EngineerOnly } from "@/src/components/dashboard/engineer-only";
import { PageContainer } from "@/src/components/dashboard/page-container";
import { SystemDesignGenerator } from "@/src/features/system-design/components/system-design-generator";

export const metadata: Metadata = {
  title: "Latency Blueprint · DevLens",
  description:
    "Map data-fetching boundaries and caching (edge, SWR, batching) to cut network latency off the main thread.",
};

export default function SystemDesignPage() {
  return (
    <AppShell title="Latency Blueprint" eyebrow="Edge, caching & data-fetching">
      <PageContainer>
        <EngineerOnly>
          <SystemDesignGenerator />
        </EngineerOnly>
      </PageContainer>
    </AppShell>
  );
}
