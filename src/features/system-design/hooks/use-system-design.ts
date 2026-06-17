"use client";

import { useMutation } from "@tanstack/react-query";
import type { SystemDesign } from "../types";

async function generate(description: string): Promise<SystemDesign> {
  const response = await fetch("/api/system-design", {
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
  return data as SystemDesign;
}

/** Drives the system design generator: call `mutate(description)`. */
export function useSystemDesign() {
  return useMutation({ mutationFn: generate });
}
