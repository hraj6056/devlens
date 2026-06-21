import Link from "next/link";
import type { LucideIcon } from "lucide-react";

/**
 * Standard empty state — icon + title + sub + optional CTA. Keeps "no data yet"
 * views from looking broken (dashboard, reports, any pre-result screen).
 */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: { label: string; href: string };
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="border-line-soft bg-fill grid size-12 place-items-center rounded-2xl border">
        <Icon className="text-muted size-6" strokeWidth={1.6} />
      </div>
      <h3 className="font-display text-ink mt-4 text-lg font-semibold">{title}</h3>
      <p className="text-muted mt-1.5 max-w-sm text-sm leading-6">{description}</p>
      {action ? (
        <Link
          href={action.href}
          prefetch={false}
          className="bg-primary text-primary-foreground hover:bg-primary/80 mt-4 inline-flex h-10 items-center justify-center rounded-lg px-4 text-sm font-semibold transition-colors"
        >
          {action.label}
        </Link>
      ) : null}
    </div>
  );
}
