import type { Metadata } from "next";
import { AppShell } from "@/src/components/dashboard/app-shell";
import { EngineerOnly } from "@/src/components/dashboard/engineer-only";
import { PageContainer } from "@/src/components/dashboard/page-container";
import { CodeReview } from "@/src/features/review/components/code-review";

export const metadata: Metadata = {
  title: "Execution Pre-flight · DevLens",
  description:
    "Catch render-loop and reconciliation issues before they ship — offline AST lints + a performance-focused refactor.",
};

export default function ReviewPage() {
  return (
    <AppShell title="Execution Pre-flight" eyebrow="Render & runtime checks">
      <PageContainer size="wide">
        <EngineerOnly>
          <CodeReview />
        </EngineerOnly>
      </PageContainer>
    </AppShell>
  );
}
