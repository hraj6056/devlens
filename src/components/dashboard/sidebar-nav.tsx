"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { usePersona } from "@/src/features/settings/persona-store";
import {
  Boxes,
  Code2,
  Cpu,
  GitPullRequest,
  Gauge,
  History,
  Info,
  LayoutDashboard,
  type LucideIcon,
  Package,
  Palette,
  Settings,
  Workflow,
} from "lucide-react";

type Group = "Analyze" | "Diagnose" | "Workspace";
/** `operator: true` → also shown in the simple Pulse persona; others are Engineer-only.
 *  `pulseLabel` overrides the label in Pulse (where the surface morphs to a simpler tool). */
type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  group: Group;
  operator?: boolean;
  pulseLabel?: string;
};

const NAV: NavItem[] = [
  { label: "Dashboard", href: "/", group: "Analyze", icon: LayoutDashboard, operator: true },
  { label: "Audit", href: "/audit", group: "Analyze", icon: Gauge, operator: true },
  { label: "Bundle Analyzer", href: "/bundle", group: "Analyze", icon: Package },
  { label: "Memory Snapshot", href: "/memory", group: "Analyze", icon: Cpu },
  { label: "Architecture", href: "/architecture", group: "Diagnose", icon: Boxes },
  { label: "System Design", href: "/system-design", group: "Diagnose", icon: Workflow },
  { label: "Code Review", href: "/review", group: "Diagnose", icon: Code2 },
  { label: "Design System", href: "/design-system", group: "Diagnose", icon: Palette },
  { label: "History", href: "/reports", group: "Workspace", icon: History, operator: true },
  { label: "GitHub Pipeline", href: "/pipeline", group: "Workspace", icon: GitPullRequest },
  { label: "Settings", href: "/settings", group: "Workspace", icon: Settings, operator: true },
  { label: "About", href: "/about", group: "Workspace", icon: Info, operator: true },
];

const GROUPS: Group[] = ["Analyze", "Diagnose", "Workspace"];

function isActive(href: string, pathname: string): boolean {
  // Same-page anchors (e.g. "/#reports") aren't a distinct route — never mark them active.
  if (href.includes("#")) return false;
  if (href === "/") return pathname === "/";
  return pathname.startsWith(href);
}

export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  // Hydration-safe persona (see usePersona) — avoids app-wide React #418 for users
  // who persisted "pulse"; the mismatch otherwise regenerated the tree.
  const persona = usePersona();
  // Pulse sees a lean nav (no deep-engineering tools); engineer sees everything.
  const visible = persona === "pulse" ? NAV.filter((item) => item.operator) : NAV;

  return (
    <nav className="mt-7 flex-1 space-y-5 overflow-y-auto" aria-label="Primary navigation">
      {GROUPS.filter((group) => visible.some((item) => item.group === group)).map((group) => (
        <div key={group}>
          <p className="text-faint px-3 pb-1.5 font-mono text-[10px] font-medium tracking-[0.16em] uppercase">
            {group}
          </p>
          <div className="space-y-0.5">
            {visible
              .filter((item) => item.group === group)
              .map((item) => {
                const active = isActive(item.href, pathname);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    // Persistent shell links to all routes; viewport-prefetch would pull
                    // every heavy route chunk (recharts/xyflow/codemirror) on load. Fetch
                    // on click instead — keeps initial JS lean.
                    prefetch={false}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={`group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      active ? "text-ink bg-fill" : "text-muted hover:text-ink hover:bg-fill"
                    }`}
                  >
                    {active ? (
                      <span className="bg-primary absolute top-1/2 left-0 h-5 w-0.5 -translate-y-1/2 rounded-full shadow-[0_0_8px_var(--color-accent-glow)]" />
                    ) : null}
                    <Icon
                      className={`size-[18px] shrink-0 ${active ? "text-primary" : "text-faint group-hover:text-muted"}`}
                      strokeWidth={1.8}
                    />
                    {persona === "pulse" && item.pulseLabel ? item.pulseLabel : item.label}
                  </Link>
                );
              })}
          </div>
        </div>
      ))}
    </nav>
  );
}
