export type SizedItem = {
  name: string;
  bytes: number;
};

export type DuplicatePackage = {
  name: string;
  copies: number;
  locations: string[];
};

/** Messages exchanged with the analyzer web worker. */
export type BundleWorkerRequest = { text: string };
export type BundleWorkerResponse = { report: BundleReport } | { error: string };

/** Deterministic analysis of a webpack/Next `stats.json` — stable UI model. */
export type BundleReport = {
  totalBytes: number;
  assetCount: number;
  moduleCount: number;
  initialBytes: number;
  asyncChunkCount: number;
  vendorBytes: number;
  appBytes: number;
  largestAssets: SizedItem[];
  largestModules: SizedItem[];
  duplicatePackages: DuplicatePackage[];
  suggestions: string[];
};
