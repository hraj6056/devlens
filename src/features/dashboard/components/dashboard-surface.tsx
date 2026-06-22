"use client";

import { usePersonaStore } from "@/src/features/settings/persona-store";
import { Dashboard } from "./dashboard";
import { OperatorDashboard } from "./operator-dashboard";

/** Landing morphs by persona: Operator → macro health wall; Engineer → full telemetry dashboard. */
export function DashboardSurface() {
  const persona = usePersonaStore((s) => s.persona);
  return persona === "operator" ? <OperatorDashboard /> : <Dashboard />;
}
