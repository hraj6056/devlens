"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Accessible tabs (role=tablist/tab/tabpanel, roving tabindex, arrow/Home/End keys).
 * Hand-rolled to avoid the Base UI Select-family bugs; controlled via value/onValueChange.
 */
type TabsContextValue = { value: string; onValueChange: (value: string) => void };
const TabsContext = React.createContext<TabsContextValue | null>(null);

function useTabsContext(): TabsContextValue {
  const ctx = React.useContext(TabsContext);
  if (!ctx) throw new Error("Tabs.* must be used within <Tabs>");
  return ctx;
}

function Tabs({
  value,
  onValueChange,
  className,
  children,
  ...props
}: {
  value: string;
  onValueChange: (value: string) => void;
} & Omit<React.ComponentProps<"div">, "onChange">) {
  const ctx = React.useMemo(() => ({ value, onValueChange }), [value, onValueChange]);
  return (
    <div data-slot="tabs" className={cn("min-w-0", className)} {...props}>
      <TabsContext.Provider value={ctx}>{children}</TabsContext.Provider>
    </div>
  );
}

function TabsList({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      role="tablist"
      data-slot="tabs-list"
      className={cn("border-line relative flex min-w-0 flex-wrap items-center gap-1 border-b", className)}
      {...props}
    />
  );
}

function TabsTab({ value, className, ...props }: { value: string } & React.ComponentProps<"button">) {
  const { value: active, onValueChange } = useTabsContext();
  const selected = active === value;

  function handleKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const tabs = Array.from(
      event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? [],
    );
    const i = tabs.indexOf(event.currentTarget);
    const next =
      event.key === "ArrowRight"
        ? tabs[(i + 1) % tabs.length]
        : event.key === "ArrowLeft"
          ? tabs[(i - 1 + tabs.length) % tabs.length]
          : event.key === "Home"
            ? tabs[0]
            : tabs[tabs.length - 1];
    next?.focus();
    next?.click();
  }

  return (
    <button
      type="button"
      role="tab"
      aria-selected={selected}
      data-selected={selected || undefined}
      data-slot="tabs-tab"
      tabIndex={selected ? 0 : -1}
      onClick={() => onValueChange(value)}
      onKeyDown={handleKeyDown}
      className={cn(
        "text-muted hover:text-ink relative -mb-px cursor-pointer border-b-2 border-transparent px-3 py-2 text-sm font-medium transition-colors",
        "aria-selected:text-ink aria-selected:border-primary",
        "data-[selected]:text-ink data-[selected]:border-primary",
        className,
      )}
      {...props}
    />
  );
}

function TabsPanel({ value, className, ...props }: { value: string } & React.ComponentProps<"div">) {
  const { value: active } = useTabsContext();
  if (active !== value) return null;
  return (
    <div
      role="tabpanel"
      data-slot="tabs-panel"
      className={cn("animate-rise mt-4 min-w-0 focus-visible:outline-none", className)}
      {...props}
    />
  );
}

export { Tabs, TabsList, TabsTab, TabsPanel };
