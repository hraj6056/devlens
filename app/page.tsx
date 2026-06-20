import { AppShell } from "@/src/components/dashboard/app-shell";
import { Dashboard } from "@/src/features/dashboard/components/dashboard";

export default function Home() {
  return (
    <AppShell title="Dashboard" eyebrow="Observatory">
      <main id="dashboard" className="scroll-mt-24 overflow-x-hidden px-4 py-5 sm:px-6 sm:py-6 lg:px-10">
        <Dashboard />
      </main>
    </AppShell>
  );
}
