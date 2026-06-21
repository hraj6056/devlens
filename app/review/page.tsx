import type { Metadata } from "next";
import { AppShell } from "@/src/components/dashboard/app-shell";
import { PageContainer } from "@/src/components/dashboard/page-container";
import { CodeReview } from "@/src/features/review/components/code-review";

export const metadata: Metadata = {
  title: "Code Review · DevLens",
  description: "Paste a React component and get a quality review with an improved version.",
};

export default function ReviewPage() {
  return (
    <AppShell title="Code Review" eyebrow="Quality assistant">
      <PageContainer size="wide">
        <CodeReview />
      </PageContainer>
    </AppShell>
  );
}
