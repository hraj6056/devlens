import { ArrowLeft } from "lucide-react";
import { ThemeToggle } from "@/src/components/dashboard/theme-toggle";
import { BundleAnalyzer } from "@/src/features/bundle/components/bundle-analyzer";

/**
 * Zone entry. Deliberately does NOT reuse the host's AppShell: its sidebar uses
 * <Link> to host routes, which would be basePath-prefixed (→ /bundle/...) and
 * break across zones. Cross-zone navigation uses a plain <a> (hard navigation).
 */
export default function BundleZonePage() {
  return (
    <div className="text-ink min-h-screen overflow-x-hidden">
      <header className="border-line bg-canvas/70 sticky top-0 z-10 flex items-center justify-between border-b px-4 py-4 backdrop-blur-xl sm:px-6 lg:px-10">
        <div className="flex items-center gap-3">
          {/* Plain anchor → hard navigation back to the HOST zone. Must not be
              next/link: that would soft-navigate within this (basePath:/bundle)
              app and never reach the host. The Next rule wrongly assumes "/" is
              a local page. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a
            href="/"
            className="text-muted hover:text-ink inline-flex items-center gap-1.5 text-sm font-medium transition-colors"
          >
            <ArrowLeft className="size-4" />
            Dashboard
          </a>
          <span className="text-line">/</span>
          <div>
            <p className="text-faint font-mono text-[10px] tracking-[0.16em] uppercase">Build insights</p>
            <h1 className="font-display text-ink text-xl font-semibold tracking-tight">Bundle Analyzer</h1>
          </div>
          <span className="border-line bg-fill text-faint ml-1 rounded-full border px-2 py-0.5 font-mono text-[10px]">
            zone
          </span>
        </div>
        <ThemeToggle />
      </header>
      <main className="overflow-x-hidden px-3 py-4 sm:px-6 sm:py-6 lg:px-8">
        <BundleAnalyzer />
      </main>
    </div>
  );
}
