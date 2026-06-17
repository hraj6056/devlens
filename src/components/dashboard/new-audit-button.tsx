"use client";

import { usePathname, useRouter } from "next/navigation";

export function NewAuditButton() {
  const router = useRouter();
  const pathname = usePathname();

  function focusInput() {
    const el = document.getElementById("audit-url") as HTMLInputElement | null;
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.focus();
    el.select();
  }

  function handleClick() {
    if (pathname !== "/") {
      router.push("/");
      // Wait for the dashboard route to mount before focusing the field.
      window.setTimeout(focusInput, 350);
    } else {
      focusInput();
    }
  }

  return (
    <button
      onClick={handleClick}
      className="group border-accent/30 bg-accent/10 text-accent hover:bg-accent/20 inline-flex shrink-0 items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-semibold transition-colors"
    >
      <span className="bg-accent size-1.5 rounded-full shadow-[0_0_8px_var(--color-accent-glow)]" />
      New audit
    </button>
  );
}
