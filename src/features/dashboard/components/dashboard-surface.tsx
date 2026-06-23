"use client";

import { usePersona } from "@/src/features/settings/persona-store";
import { Dashboard } from "./dashboard";
import { PulseDashboard } from "./pulse-dashboard";

/** Landing morphs by persona: Pulse → macro health wall; Engineer → full telemetry dashboard. */
export function DashboardSurface() {
  // Hydration-safe persona — see usePersona(). Reading the raw persisted store here
  // would trip React #418 for "pulse" users (tree regenerated → Selects flicker).
  const persona = usePersona();
  return persona === "pulse" ? <PulseDashboard /> : <Dashboard />;
}
