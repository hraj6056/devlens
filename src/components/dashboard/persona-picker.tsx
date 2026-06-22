"use client";

import { useSyncExternalStore } from "react";
import { Gauge, Wrench } from "lucide-react";
import { usePersonaStore, type DevLensPersona } from "@/src/features/settings/persona-store";

/** True only after client hydration — no setState/effect, so no hydration flash or lint nag. */
const NOOP = () => () => {};
function useHydrated() {
  return useSyncExternalStore(
    NOOP,
    () => true,
    () => false,
  );
}

const CHOICES: { value: DevLensPersona; icon: typeof Gauge; title: string; blurb: string; accent: string }[] =
  [
    {
      value: "operator",
      icon: Gauge,
      title: "Operator",
      blurb:
        "Product, QA, release teams. Core Web Vitals, budgets, and plain-language trends — no code or jargon.",
      accent: "hover:border-good/60",
    },
    {
      value: "engineer",
      icon: Wrench,
      title: "Engineer",
      blurb:
        "Performance + infra engineers. Full cockpit: CDP coverage, AST lints, bundle/memory diagnostics, pipeline config.",
      accent: "hover:border-accent/60",
    },
  ];

/**
 * First-run gateway. Shown only after mount (avoids a hydration flash for returning
 * users) when no persona has been chosen. Picking one sets persona + chosen=true.
 */
export function PersonaPicker() {
  const chosen = usePersonaStore((s) => s.chosen);
  const setPersona = usePersonaStore((s) => s.setPersona);
  const hydrated = useHydrated();

  if (!hydrated || chosen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 px-4 backdrop-blur-md">
      <div className="border-line bg-surface w-full max-w-2xl rounded-2xl border p-6 shadow-2xl sm:p-8">
        <span className="text-accent font-mono text-[10px] font-semibold tracking-[0.18em] uppercase">
          DevLens
        </span>
        <h2 className="font-display text-ink mt-2 text-2xl font-bold tracking-tight">
          Choose your workspace
        </h2>
        <p className="text-muted mt-1 text-sm">
          Sets the data density for your role. Switch anytime from the header toggle.
        </p>
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {CHOICES.map((c) => {
            const Icon = c.icon;
            return (
              <button
                key={c.value}
                type="button"
                onClick={() => setPersona(c.value)}
                className={`border-line bg-fill/40 hover:bg-fill group flex flex-col rounded-xl border p-5 text-left transition-colors ${c.accent}`}
              >
                <span className="flex items-center gap-2">
                  <Icon className="text-muted size-4" />
                  <span className="text-ink text-sm font-semibold">{c.title}</span>
                </span>
                <span className="text-muted mt-2 text-xs leading-relaxed">{c.blurb}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
