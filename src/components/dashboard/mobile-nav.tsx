"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { SidebarNav } from "./sidebar-nav";

export function MobileNav() {
  const [open, setOpen] = useState(false);

  // Lock body scroll while the drawer is open.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        aria-label="Open navigation"
        onClick={() => setOpen(true)}
        className="border-line text-muted hover:text-ink grid size-9 shrink-0 place-items-center rounded-lg border transition-colors lg:hidden"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          className="size-5"
        >
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>

      {open && typeof document !== "undefined"
        ? createPortal(
            <div className="fixed inset-0 z-[100] lg:hidden">
              <button
                aria-label="Close navigation"
                className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                onClick={() => setOpen(false)}
              />
              <div className="border-line bg-surface absolute inset-y-0 left-0 flex w-72 max-w-[82%] flex-col border-r px-4 py-6">
                <div className="flex items-center justify-between px-2">
                  <Link href="/" onClick={() => setOpen(false)} className="flex items-center gap-3">
                    <span className="bg-primary font-display text-primary-foreground grid size-9 place-items-center rounded-lg text-sm font-bold">
                      PL
                    </span>
                    <span className="font-display text-ink text-[15px] font-semibold tracking-tight">
                      PerfLens AI
                    </span>
                  </Link>
                  <button
                    type="button"
                    aria-label="Close"
                    onClick={() => setOpen(false)}
                    className="text-muted hover:text-ink grid size-8 place-items-center rounded-md"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      className="size-5"
                    >
                      <path d="M6 6l12 12M18 6L6 18" />
                    </svg>
                  </button>
                </div>
                <SidebarNav onNavigate={() => setOpen(false)} />
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
