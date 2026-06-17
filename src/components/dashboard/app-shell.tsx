import Link from "next/link";
import { MobileNav } from "./mobile-nav";
import { NewAuditButton } from "./new-audit-button";
import { SidebarNav } from "./sidebar-nav";

type AppShellProps = {
  children: React.ReactNode;
  title?: string;
  eyebrow?: string;
};

export function AppShell({
  children,
  title = "Audit command center",
  eyebrow = "Production workspace",
}: AppShellProps) {
  return (
    <div className="text-ink min-h-screen overflow-x-hidden">
      <aside className="border-line bg-surface/70 fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r px-4 py-6 backdrop-blur-xl lg:flex">
        <Link href="/" className="group flex items-center gap-3 px-2">
          <span className="bg-accent font-display text-canvas grid size-9 place-items-center rounded-lg text-sm font-bold shadow-[0_0_20px_-2px_var(--color-accent-glow)]">
            PL
          </span>
          <span>
            <span className="font-display text-ink block text-[15px] font-semibold tracking-tight">
              PerfLens AI
            </span>
            <span className="text-faint block font-mono text-[10px] tracking-[0.12em] uppercase">
              Frontend intelligence
            </span>
          </span>
        </Link>

        <SidebarNav />

        <div className="border-line-soft mt-auto rounded-lg border bg-white/[0.02] p-3">
          <div className="flex items-center gap-2">
            <span className="bg-good size-2 animate-pulse rounded-full shadow-[0_0_8px_#57e08f]" />
            <p className="text-muted font-mono text-[11px]">PageSpeed · Gemini</p>
          </div>
          <p className="text-faint mt-1 text-[11px]">Live engines connected</p>
        </div>
      </aside>

      <div className="relative z-[1] lg:pl-64">
        <header className="border-line bg-canvas/70 sticky top-0 z-10 border-b px-4 py-4 backdrop-blur-xl sm:px-6 lg:px-10">
          <div className="mx-auto flex w-full max-w-6xl min-w-0 items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <MobileNav />
              <div className="min-w-0">
                <p className="text-faint font-mono text-[10px] font-medium tracking-[0.16em] uppercase">
                  {eyebrow}
                </p>
                <h1 className="font-display text-ink truncate text-xl font-semibold tracking-tight sm:text-[26px]">
                  {title}
                </h1>
              </div>
            </div>
            <NewAuditButton />
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}
