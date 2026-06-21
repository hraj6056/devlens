"use client";

import { useMutation } from "@tanstack/react-query";

export type PackageSize = { name: string; version: string; size: number; gzip: number };

/** Look up a single package's minified+gzip size via the cached bundlephobia proxy. */
export function usePackageSize() {
  return useMutation<PackageSize, Error, string>({
    mutationFn: async (pkg) => {
      const res = await fetch(`/api/bundlephobia?package=${encodeURIComponent(pkg.trim())}`);
      const data = (await res.json()) as PackageSize & { error?: string };
      if (!res.ok || data.error) throw new Error(data.error ?? `Lookup failed (${res.status}).`);
      return data;
    },
  });
}
