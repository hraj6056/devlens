"use client";

import { usePersonaStore } from "@/src/features/settings/persona-store";
import { PulseView } from "@/src/features/pulse/components/pulse-view";
import { AuditTabs } from "./audit-tabs";

/** /audit morphs by persona: Operator → simple Pulse view; Engineer → full tabbed cockpit. */
export function AuditSurface() {
  const persona = usePersonaStore((s) => s.persona);
  return persona === "operator" ? <PulseView /> : <AuditTabs />;
}
