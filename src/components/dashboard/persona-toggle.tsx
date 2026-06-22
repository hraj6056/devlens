"use client";

import { usePersonaStore, type DevLensPersona } from "@/src/features/settings/persona-store";

const OPTIONS: { value: DevLensPersona; label: string }[] = [
  { value: "operator", label: "Operator" },
  { value: "engineer", label: "Engineer" },
];

/** Global surface switch — morphs every view between the simple and full personas. */
export function PersonaToggle() {
  const persona = usePersonaStore((s) => s.persona);
  const setPersona = usePersonaStore((s) => s.setPersona);

  return (
    <div
      className="border-line flex overflow-hidden rounded-lg border"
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
