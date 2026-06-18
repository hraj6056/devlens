"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <button
      type="button"
      aria-label="Toggle theme"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      className="border-line text-muted hover:text-ink grid size-9 shrink-0 place-items-center rounded-lg border transition-colors"
    >
      <Sun className="hidden size-[18px] dark:block" strokeWidth={1.8} />
      <Moon className="block size-[18px] dark:hidden" strokeWidth={1.8} />
    </button>
  );
}
