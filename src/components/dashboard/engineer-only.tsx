"use client";

import { Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePersona, usePersonaStore } from "@/src/features/settings/persona-store";

/**
 * Guards engineer-only routes. In the Pulse persona (where these are hidden from
 * the sidebar) a direct URL would otherwise expose the full engineer tool — instead
 * show a clean switch prompt. Engineer persona renders the tool.
 */
export function EngineerOnly({ children }: Readonly<{ children: React.ReactNode }>) {
  const persona = usePersona(); // hydration-safe — raw store would trip #418 (see usePersona)
  const setPersona = usePersonaStore((s) => s.setPersona);

  if (persona === "pulse") {
    return (
      <div className="panel flex flex-col items-center justify-center px-6 py-16 text-center">
        <div className="border-line-soft bg-fill grid size-12 place-items-center rounded-2xl border">
          <Wrench className="text-muted size-6" strokeWidth={1.6} />
        </div>
        <h3 className="font-display text-ink mt-4 text-lg font-semibold">Studio workspace</h3>
        <p className="text-muted mt-1.5 max-w-sm text-sm leading-6">
          This is a deep engineering tool. Switch to Studio to use it.
        </p>
        <Button onClick={() => setPersona("studio")} className="mt-4">
          Switch to Studio
        </Button>
      </div>
    );
  }

  return <>{children}</>;
}
