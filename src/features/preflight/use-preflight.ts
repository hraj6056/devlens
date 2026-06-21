"use client";

import { useMutation } from "@tanstack/react-query";

export type CssReport = {
  url: string;
  sheets: number;
  cssBytes: number;
  rules: number;
  selectors: number;
  declarations: number;
  importants: number;
  uniqueColors: number;
  mediaQueries: number;
  maxSpecificity: string;
};

export type SecurityReport = {
  host: string;
  grade: string;
  score: number;
  failed: number;
  passed: number;
  total: number;
  detailsUrl: string;
};

async function post<T>(path: string, url: string): Promise<T> {
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok || data.error) throw new Error(data.error ?? `Request failed (${res.status}).`);
  return data;
}

/** CSS complexity audit (server fetches + analyzes the page's CSS). */
export function useCssAnalyze() {
  return useMutation<CssReport, Error, string>({ mutationFn: (url) => post("/api/css-analyze", url) });
}

/** Mozilla Observatory security grade for the URL's host. */
export function useObservatory() {
  return useMutation<SecurityReport, Error, string>({ mutationFn: (url) => post("/api/observatory", url) });
}
