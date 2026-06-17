import type { Metadata } from "next";
import { AppShell } from "@/src/components/dashboard/app-shell";
import { ArchitectureGenerator } from "@/src/features/architecture/components/architecture-generator";

export const metadata: Metadata = {
  title: "Architecture Generator · PerfLens AI",
  description: "Turn a feature description into a feature-first frontend architecture plan.",
};

export default function ArchitecturePage() {
  return (
    <AppShell title="Architecture Generator" eyebrow="Design assistant">
      <main className="overflow-x-hidden px-3 py-4 sm:px-6 sm:py-6 lg:px-8">
        <ArchitectureGenerator />
      </main>
    </AppShell>
  );
}
