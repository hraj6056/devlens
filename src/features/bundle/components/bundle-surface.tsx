"use client";

import { usePersonaStore } from "@/src/features/settings/persona-store";
import { BundleScorecard } from "./bundle-scorecard";
import { BundleTabs } from "./bundle-tabs";

/** /bundle morphs by persona: Pulse → budget scorecard; Engineer → full tabs (treemap/deps/sourcemap). */
export function BundleSurface() {
  const persona = usePersonaStore((s) => s.persona);
  return persona === "pulse" ? <BundleScorecard /> : <BundleTabs />;
}
