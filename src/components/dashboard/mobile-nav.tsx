"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { DevLensLogo } from "./devlens-logo";
import { PersonaToggle } from "./persona-toggle";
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
        <Menu className="size-5" strokeWidth={1.8} />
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
                    <DevLensLogo className="size-9 rounded-lg" />
                    <span className="font-display text-ink text-[15px] font-semibold tracking-tight">
                      DevLens
                    </span>
                  </Link>
                  <button
                    type="button"
                    aria-label="Close"
                    onClick={() => setOpen(false)}
                    className="text-muted hover:text-ink grid size-8 place-items-center rounded-md"
                  >
                    <X className="size-5" strokeWidth={1.8} />
                  </button>
                </div>
                <SidebarNav onNavigate={() => setOpen(false)} />
                <div className="border-line-soft mt-auto border-t px-2 pt-4">
                  <p className="text-faint mb-2 font-mono text-[10px] tracking-wider uppercase">Workspace</p>
                  <PersonaToggle />
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
