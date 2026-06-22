"use client";

import { usePersonaStore } from "@/src/features/settings/persona-store";
import { Dashboard } from "./dashboard";
import { PulseDashboard } from "./pulse-dashboard";

/** Landing morphs by persona: Pulse → macro health wall; Engineer → full telemetry dashboard. */
export function DashboardSurface() {
  const persona = usePersonaStore((s) => s.persona);
  return persona === "pulse" ? <PulseDashboard /> : <Dashboard />;
}
