import Link from "next/link";
import { APP_VERSION, GIT_SHA, VERSION_LABEL } from "@/src/lib/version";
import { DevLensLogo } from "./devlens-logo";
import { EngineStatus } from "./engine-status";
import { MobileNav } from "./mobile-nav";
import { NewAuditButton } from "./new-audit-button";
import { SidebarNav } from "./sidebar-nav";
import { ThemeToggle } from "./theme-toggle";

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
          <span className="border-line bg-card grid size-9 place-items-center rounded-lg border shadow-[0_0_20px_-4px_var(--color-accent-glow)]">
            <DevLensLogo className="size-7" />
          </span>
          <span>
            <span className="font-display text-ink block text-[15px] font-semibold tracking-tight">
              DevLens
            </span>
            <span className="text-faint block font-mono text-[10px] tracking-[0.12em] uppercase">
              Engineering observatory
            </span>
          </span>
        </Link>

        <SidebarNav />

        <EngineStatus />

        {GIT_SHA === "dev" ? (
          <p className="text-faint mt-3 px-2 font-mono text-[10px] tracking-wide">{VERSION_LABEL}</p>
        ) : (
          <a
            href={`https://github.com/hraj6056/devlens/commit/${GIT_SHA}`}
            target="_blank"
            rel="noreferrer"
            className="text-faint hover:text-muted mt-3 px-2 font-mono text-[10px] tracking-wide transition-colors"
            title={`Build ${APP_VERSION} · commit ${GIT_SHA}`}
          >
            {VERSION_LABEL}
          </a>
        )}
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
            <div className="flex shrink-0 items-center gap-2">
              <ThemeToggle />
              <NewAuditButton />
            </div>
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}
