import { AppShell } from "@/src/components/dashboard/app-shell";
import { PageContainer } from "@/src/components/dashboard/page-container";
import { Dashboard } from "@/src/features/dashboard/components/dashboard";

export default function Home() {
  return (
    <AppShell title="Dashboard" eyebrow="Observatory">
      <PageContainer size="wide">
        <Dashboard />
      </PageContainer>
    </AppShell>
  );
}
