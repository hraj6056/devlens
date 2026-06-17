"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type NavItem = { label: string; href: string; icon: string; group: "Analyze" | "Design" | "Workspace" };

// Single-path icons (stroke), keyed inline to keep the nav self-contained.
const NAV: NavItem[] = [
  {
    label: "Dashboard",
    href: "/",
    group: "Analyze",
    icon: "M3 13h8V3H3v10Zm0 8h8v-6H3v6Zm10 0h8V11h-8v10Zm0-18v6h8V3h-8Z",
  },
  {
    label: "Architecture",
    href: "/architecture",
    group: "Design",
    icon: "M4 4h7v7H4V4Zm9 9h7v7h-7v-7ZM7.5 11v2m9-2v2M11 16.5h2",
  },
  {
    label: "System Design",
    href: "/system-design",
    group: "Design",
    icon: "M12 3v4m0 10v4M3 12h4m10 0h4M7.5 7.5 10 10m4 4 2.5 2.5m0-9L14 10m-4 4-2.5 2.5",
  },
  { label: "React Review", href: "/review", group: "Design", icon: "M8 6 3 12l5 6m8-12 5 6-5 6m-2-15-4 18" },
  {
    label: "Bundle Analyzer",
    href: "/bundle",
    group: "Analyze",
    icon: "M21 16V8l-9-5-9 5v8l9 5 9-5ZM3.3 7.5 12 12m0 0 8.7-4.5M12 12v9",
  },
  {
    label: "Reports",
    href: "/reports",
    group: "Workspace",
    icon: "M6 2h9l5 5v15H6V2Zm9 0v5h5M9 13h6m-6 4h6",
  },
  {
    label: "Settings",
    href: "/settings",
    group: "Workspace",
    icon: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm8-3a8 8 0 0 0-.2-1.8l2-1.5-2-3.4-2.3 1a8 8 0 0 0-3-1.8L14 1h-4l-.5 2.7a8 8 0 0 0-3 1.7l-2.3-1-2 3.4 2 1.5a8 8 0 0 0 0 3.6l-2 1.5 2 3.4 2.3-1a8 8 0 0 0 3 1.8L10 23h4l.5-2.7a8 8 0 0 0 3-1.7l2.3 1 2-3.4-2-1.5c.1-.6.2-1.2.2-1.8Z",
  },
];

const GROUPS = ["Analyze", "Design", "Workspace"] as const;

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
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={`group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    active ? "text-ink bg-white/[0.04]" : "text-muted hover:text-ink hover:bg-white/[0.02]"
                  }`}
                >
                  {active ? (
                    <span className="bg-accent absolute top-1/2 left-0 h-5 w-0.5 -translate-y-1/2 rounded-full shadow-[0_0_8px_var(--color-accent-glow)]" />
                  ) : null}
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={`size-[18px] shrink-0 ${active ? "text-accent" : "text-faint group-hover:text-muted"}`}
                  >
                    <path d={item.icon} />
                  </svg>
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}
