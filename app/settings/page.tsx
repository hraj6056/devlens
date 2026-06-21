import type { Metadata } from "next";
import { AppShell } from "@/src/components/dashboard/app-shell";
import { PageContainer } from "@/src/components/dashboard/page-container";
import { ApiKeysForm } from "@/src/features/settings/components/api-keys-form";
import { ResetLocalData } from "@/src/features/settings/components/reset-local-data";
import { UsagePanel } from "@/src/features/settings/components/usage-panel";

export const metadata: Metadata = {
  title: "Settings · DevLens",
  description: "Bring-your-own-key configuration for DevLens.",
};

export default function SettingsPage() {
  return (
    <AppShell title="Settings" eyebrow="Configuration">
      <PageContainer>
        <ApiKeysForm />
        <UsagePanel />
        <ResetLocalData />
      </PageContainer>
    </AppShell>
  );
}
