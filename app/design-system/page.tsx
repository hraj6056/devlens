import type { Metadata } from "next";
import { AppShell } from "@/src/components/dashboard/app-shell";
import { EngineerOnly } from "@/src/components/dashboard/engineer-only";
import { PageContainer } from "@/src/components/dashboard/page-container";
import { analyzeDesignSystem } from "@/src/features/design-system/analyze";
import { DesignSystemReportView } from "@/src/features/design-system/components/design-system-report";
import { RuntimeContrastPanel } from "@/src/features/design-system/components/runtime-contrast-panel";
import { CssDriftPanel } from "@/src/features/design-system/components/css-drift-panel";

export const metadata: Metadata = {
  title: "Design System · DevLens",
  description:
    "Token drift + WCAG contrast audit — flags hardcoded colors that duplicate a token and unsafe token pairs, with the exact fix.",
};

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default function DesignSystemPage() {
  // Mode B (audit) — dogfoods DevLens by scanning its own repo.
  const report = analyzeDesignSystem(process.cwd());

  return (
    <AppShell title="Design System" eyebrow="Token drift & contrast">
      <PageContainer size="wide">
        <EngineerOnly>
          <DesignSystemReportView report={report} />
          <RuntimeContrastPanel />
          <CssDriftPanel />
        </EngineerOnly>
      </PageContainer>
    </AppShell>
  );
}
