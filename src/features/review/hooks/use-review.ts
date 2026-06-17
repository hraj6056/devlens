"use client";

import { useMutation } from "@tanstack/react-query";
import type { ReviewResult } from "../types";

async function review(code: string): Promise<ReviewResult> {
  const response = await fetch("/api/review", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code }),
  });

  const data: unknown = await response.json();
  if (!response.ok) {
    const message =
      typeof data === "object" && data && "error" in data ? String(data.error) : "Review failed";
    throw new Error(message);
  }
  return data as ReviewResult;
}

/** Drives the code review: call `mutate(code)`. */
export function useReview() {
  return useMutation({ mutationFn: review });
}
