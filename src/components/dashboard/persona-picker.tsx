"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Gauge, Wrench, X } from "lucide-react";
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
      value: "pulse",
      icon: Gauge,
      title: "Pulse",
      blurb:
        "Product, QA, release teams. Core Web Vitals, budgets, and plain-language trends — no code or jargon.",
      accent: "hover:border-good/60",
    },
    {
      value: "studio",
      icon: Wrench,
      title: "Studio",
      blurb:
        "Performance + infra engineers. Full cockpit: CDP coverage, AST lints, bundle/memory diagnostics, pipeline config.",
      accent: "hover:border-accent/60",
    },
  ];

/**
 * First-run gateway. Shown only after mount (avoids a hydration flash for returning
 * users) when no persona has been chosen. Picking one sets persona + chosen=true.
 * Dismissible — Escape, the ✕, the Skip link, or clicking the backdrop all default to
 * Pulse and mark chosen (so it never re-traps a visitor, e.g. one landing on a 404).
 */
export function PersonaPicker() {
  const chosen = usePersonaStore((s) => s.chosen);
  const setPersona = usePersonaStore((s) => s.setPersona);
  const hydrated = useHydrated();
  const open = hydrated && !chosen;

  // Escape → dismiss (default Pulse). Listener only while open.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPersona("pulse");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setPersona]);

  if (!open) return null;

  const dismiss = () => setPersona("pulse");

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 px-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Choose your workspace"
      onClick={dismiss}
    >
      <div
        className="border-line bg-surface relative w-full max-w-2xl rounded-2xl border p-6 shadow-2xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss (continue in Pulse)"
          className="text-faint hover:text-ink absolute top-4 right-4 transition-colors"
        >
          <X className="size-4" />
        </button>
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
        <button
          type="button"
          onClick={dismiss}
          className="text-faint hover:text-ink mt-5 text-xs font-medium transition-colors"
        >
          Skip — continue in Pulse
        </button>
      </div>
    </div>
  );
}
