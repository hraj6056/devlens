"use client";

import { usePersona, usePersonaStore, type DevLensPersona } from "@/src/features/settings/persona-store";

const OPTIONS: { value: DevLensPersona; label: string }[] = [
  { value: "pulse", label: "Pulse" },
  { value: "studio", label: "Studio" },
];

/** Global surface switch — morphs every view between the simple and full personas. */
export function PersonaToggle() {
  const persona = usePersona(); // hydration-safe — see usePersona
  const setPersona = usePersonaStore((s) => s.setPersona);

  return (
    <div
      className="border-line inline-flex w-fit overflow-hidden rounded-lg border"
      role="group"
      aria-label="Workspace persona"
    >
      {OPTIONS.map((o) => {
        const active = persona === o.value;
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => setPersona(o.value)}
            aria-pressed={active}
            className={`px-3 py-1.5 font-mono text-[11px] tracking-wide transition-colors ${
              active ? "bg-fill text-ink" : "text-muted hover:text-ink"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
