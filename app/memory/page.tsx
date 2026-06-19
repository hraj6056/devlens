import type { Metadata } from "next";
import { AppShell } from "@/src/components/dashboard/app-shell";
import { MemoryAnalyzer } from "@/src/features/memory/components/memory-analyzer";

export const metadata: Metadata = {
  title: "Memory Snapshot · DevLens",
  description: "Capture or upload a heap snapshot to find detached DOM nodes, heavy retainers, and leaks.",
};

export default function MemoryPage() {
  return (
    <AppShell title="Memory Snapshot" eyebrow="Heap insights">
      <main className="overflow-x-hidden px-3 py-4 sm:px-6 sm:py-6 lg:px-8">
        <MemoryAnalyzer />
      </main>
    </AppShell>
  );
}
