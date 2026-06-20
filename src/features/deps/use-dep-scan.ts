"use client";

import { useMutation } from "@tanstack/react-query";
import { parsePackageJson, scanDeps } from "./osv";
import type { DepScanReport } from "./types";

/** Scan a pasted package.json against OSV.dev (browser-direct, keyless). */
export function useDepScan() {
  return useMutation<DepScanReport, Error, string>({
    mutationFn: async (packageJsonText) => {
      let deps;
      try {
        deps = parsePackageJson(packageJsonText);
      } catch {
        throw new Error("Could not parse package.json — paste valid JSON.");
      }
      if (deps.length === 0) throw new Error("No dependencies found in that package.json.");
      return scanDeps(deps);
    },
  });
}
