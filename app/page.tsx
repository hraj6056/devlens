import { AppShell } from "@/src/components/dashboard/app-shell";
import { PageContainer } from "@/src/components/dashboard/page-container";
import { DashboardSurface } from "@/src/features/dashboard/components/dashboard-surface";

export default function Home() {
  return (
    <AppShell title="Dashboard" eyebrow="Observatory">
      <PageContainer size="wide">
        <DashboardSurface />
      </PageContainer>
    </AppShell>
  );
}
