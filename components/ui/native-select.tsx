import * as React from "react";
import { ChevronDownIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Native <select>, styled to match the app. Replaces the Base UI popup Select:
 * the OS renders the option list, so there's no portal, no scroll-lock, no layout
 * shift on open, and it works correctly when the page is scrolled. Pass <option>s
 * as children. `placeholder` renders a disabled leading option shown when value is "".
 */
type NativeSelectProps = Omit<React.ComponentProps<"select">, "onChange"> & {
  onValueChange?: (value: string) => void;
  placeholder?: string;
};

export function NativeSelect({
  className,
  onValueChange,
  placeholder,
  value,
  children,
  ...props
}: NativeSelectProps) {
  const hasPlaceholder = typeof placeholder === "string";
  const showingPlaceholder = hasPlaceholder && (value === undefined || value === null || value === "");
  return (
    <div className="relative min-w-0">
      <select
        data-slot="native-select"
        value={value ?? ""}
        onChange={(e) => onValueChange?.(e.target.value)}
        className={cn(
          "border-input bg-surface text-ink focus-visible:border-ring focus-visible:ring-ring/50 h-10 w-full cursor-pointer appearance-none rounded-lg border py-2 pr-9 pl-3 text-sm whitespace-nowrap scheme-light-dark transition-colors outline-none focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-50",
          showingPlaceholder && "text-muted",
          className,
        )}
        {...props}
      >
        {hasPlaceholder ? (
          <option value="" disabled hidden>
            {placeholder}
          </option>
        ) : null}
        {children}
      </select>
      <ChevronDownIcon className="text-muted pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2" />
    </div>
  );
}
