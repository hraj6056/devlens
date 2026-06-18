"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Boxes,
  Code2,
  GitPullRequest,
  History,
  LayoutDashboard,
  type LucideIcon,
  Package,
  Settings,
  Workflow,
} from "lucide-react";

type Group = "Analyze" | "Design" | "Workspace";
type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  group: Group;
  /** Lives in a different multi-zones app → hard-navigate via <a>, not <Link>. */
  external?: boolean;
};

const NAV: NavItem[] = [
  { label: "Dashboard", href: "/", group: "Analyze", icon: LayoutDashboard },
  { label: "Bundle Analyzer", href: "/bundle", group: "Analyze", icon: Package, external: true },
  { label: "Architecture", href: "/architecture", group: "Design", icon: Boxes },
  { label: "System Design", href: "/system-design", group: "Design", icon: Workflow },
  { label: "Code Review", href: "/review", group: "Design", icon: Code2 },
  { label: "History", href: "/reports", group: "Workspace", icon: History },
  { label: "GitHub Pipeline", href: "/pipeline", group: "Workspace", icon: GitPullRequest },
  { label: "Settings", href: "/settings", group: "Workspace", icon: Settings },
];

const GROUPS: Group[] = ["Analyze", "Design", "Workspace"];

function isActive(href: string, pathname: string): boolean {
  // Same-page anchors (e.g. "/#reports") aren't a distinct route — never mark them active.
  if (href.includes("#")) return false;
  if (href === "/") return pathname === "/";
  return pathname.startsWith(href);
}

export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav className="mt-7 flex-1 space-y-5 overflow-y-auto" aria-label="Primary navigation">
      {GROUPS.map((group) => (
        <div key={group}>
          <p className="text-faint px-3 pb-1.5 font-mono text-[10px] font-medium tracking-[0.16em] uppercase">
            {group}
          </p>
          <div className="space-y-0.5">
            {NAV.filter((item) => item.group === group).map((item) => {
              const active = isActive(item.href, pathname);
              const Icon = item.icon;
              const className = `group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                active ? "text-ink bg-fill" : "text-muted hover:text-ink hover:bg-fill"
              }`;
              const inner = (
                <>
                  {active ? (
                    <span className="bg-primary absolute top-1/2 left-0 h-5 w-0.5 -translate-y-1/2 rounded-full shadow-[0_0_8px_var(--color-accent-glow)]" />
                  ) : null}
                  <Icon
                    className={`size-[18px] shrink-0 ${active ? "text-primary" : "text-faint group-hover:text-muted"}`}
                    strokeWidth={1.8}
                  />
                  {item.label}
                </>
              );
              // Cross-zone links must be a plain <a> (hard nav) — <Link> would
              // prefetch/soft-navigate within the host app and break.
              return item.external ? (
                <a key={item.label} href={item.href} onClick={onNavigate} className={className}>
                  {inner}
                </a>
              ) : (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={className}
                >
                  {inner}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}
