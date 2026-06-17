import Link from "next/link";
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
    <div className="min-h-screen overflow-x-hidden bg-slate-100 text-slate-950">
      <aside className="fixed inset-y-0 left-0 hidden w-72 border-r border-slate-200 bg-white px-5 py-6 lg:block">
        <Link href="/" className="flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-lg bg-slate-950 text-sm font-bold text-white">
            PL
          </div>
          <div>
            <p className="text-base font-semibold">PerfLens AI</p>
            <p className="text-xs text-slate-500">Frontend intelligence platform</p>
          </div>
        </Link>

        <SidebarNav />
      </aside>

      <div className="lg:pl-72">
        <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 px-3 py-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="mx-auto flex w-full max-w-7xl min-w-0 items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-500 uppercase">{eyebrow}</p>
              <h1 className="truncate text-xl font-semibold tracking-normal text-slate-950 sm:text-2xl">
                {title}
              </h1>
            </div>
            <Link
              href="/architecture"
              className="shrink-0 rounded-md bg-teal-700 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-800"
            >
              New plan
            </Link>
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}
