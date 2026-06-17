import type { Metadata } from "next";
import { AppShell } from "@/src/components/dashboard/app-shell";
import { SystemDesignGenerator } from "@/src/features/system-design/components/system-design-generator";

export const metadata: Metadata = {
  title: "System Design · PerfLens AI",
  description: "Generate a frontend system design with an architecture diagram from a product description.",
};

export default function SystemDesignPage() {
  return (
    <AppShell title="System Design" eyebrow="Design assistant">
      <main className="overflow-x-hidden px-3 py-4 sm:px-6 sm:py-6 lg:px-8">
        <SystemDesignGenerator />
      </main>
    </AppShell>
  );
}
