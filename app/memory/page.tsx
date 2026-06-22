import type { Metadata } from "next";
import { AppShell } from "@/src/components/dashboard/app-shell";
import { EngineerOnly } from "@/src/components/dashboard/engineer-only";
import { PageContainer } from "@/src/components/dashboard/page-container";
import { MemoryAnalyzer } from "@/src/features/memory/components/memory-analyzer";

export const metadata: Metadata = {
  title: "Memory Snapshot · DevLens",
  description: "Capture or upload a heap snapshot to find detached DOM nodes, heavy retainers, and leaks.",
};

export default function MemoryPage() {
  return (
    <AppShell title="Memory Snapshot" eyebrow="Heap insights">
      <PageContainer>
        <EngineerOnly>
          <MemoryAnalyzer />
        </EngineerOnly>
      </PageContainer>
    </AppShell>
  );
}
