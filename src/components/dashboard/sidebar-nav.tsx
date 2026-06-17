"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type NavItem = { label: string; href: string };

const NAV: NavItem[] = [
  { label: "Dashboard", href: "/" },
  { label: "Audit", href: "/#audit" },
  { label: "Architecture", href: "/architecture" },
  { label: "System Design", href: "/system-design" },
  { label: "React Review", href: "/review" },
  { label: "Bundle Analyzer", href: "/bundle" },
  { label: "Reports", href: "/#reports" },
  { label: "Settings", href: "/#settings" },
];

function isActive(href: string, pathname: string): boolean {
  const path = href.split("#")[0] || "/";
  if (path === "/") return pathname === "/";
  return pathname.startsWith(path);
}

export function SidebarNav() {
  const pathname = usePathname();

  return (
    <nav className="mt-8 space-y-1" aria-label="Primary navigation">
      {NAV.map((item) => {
        const active = isActive(item.href, pathname);
        return (
          <Link
            key={item.label}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`block rounded-md px-3 py-2 text-sm font-medium ${
              active ? "bg-slate-950 text-white" : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
