"use client";

import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useKeysStore } from "@/src/features/settings/store";

export function NewAuditButton() {
  const router = useRouter();
  const pathname = usePathname();
  // An audit only needs the PageSpeed key (Gemini powers Studio's AI Analysis, not the run).
  const hasKey = useKeysStore((s) => s.pagespeedKey.trim().length > 0);

  function focusInput() {
    const el = document.getElementById("audit-url") as HTMLInputElement | null;
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.focus();
    el.select();
  }

  function handleClick() {
    // No key → send the user to Settings to add it first.
    if (!hasKey) {
      router.push("/settings");
      return;
    }
    if (pathname !== "/audit") {
      router.push("/audit");
      // Wait for the audit route to mount before focusing the field.
      window.setTimeout(focusInput, 350);
    } else {
      focusInput();
    }
  }

  return (
    <Button
      onClick={handleClick}
      variant="outline"
      size="lg"
      className="border-primary/30 bg-primary/10 text-primary hover:bg-primary/20 shrink-0 gap-2 font-semibold"
    >
      <span className="bg-primary size-1.5 rounded-full shadow-[0_0_8px_var(--color-accent-glow)]" />
      New audit
    </Button>
  );
}
