"use client";

import { useMutation } from "@tanstack/react-query";
import type { ArchitecturePlan } from "../types";

async function generate(description: string): Promise<ArchitecturePlan> {
  const response = await fetch("/api/architecture", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ description }),
  });

  const data: unknown = await response.json();
  if (!response.ok) {
    const message =
      typeof data === "object" && data && "error" in data ? String(data.error) : "Generation failed";
    throw new Error(message);
  }
  return data as ArchitecturePlan;
}

/** Drives the architecture generator: call `mutate(description)`. */
export function useArchitecture() {
  return useMutation({ mutationFn: generate });
}
