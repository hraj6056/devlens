"use client";

import { usePersona } from "@/src/features/settings/persona-store";
import { PulseView } from "@/src/features/pulse/components/pulse-view";
import { AuditTabs } from "./audit-tabs";

/** /audit morphs by persona: Pulse → simple Pulse view; Engineer → full tabbed cockpit. */
export function AuditSurface() {
  // Hydration-safe (see usePersona): the raw persisted store would diverge from the
  // server's "studio" default and trip React #418 — which broke the strategy Select here.
  const persona = usePersona();
  return persona === "pulse" ? <PulseView /> : <AuditTabs />;
}
