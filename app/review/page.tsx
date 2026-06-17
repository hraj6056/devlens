import type { Metadata } from "next";
import { AppShell } from "@/src/components/dashboard/app-shell";
import { CodeReview } from "@/src/features/review/components/code-review";

export const metadata: Metadata = {
  title: "React Review · PerfLens AI",
  description: "Paste a React component and get a quality review with an improved version.",
};

export default function ReviewPage() {
  return (
    <AppShell title="React Code Review" eyebrow="Quality assistant">
      <main className="overflow-x-hidden px-3 py-4 sm:px-6 sm:py-6 lg:px-8">
        <CodeReview />
      </main>
    </AppShell>
  );
}
