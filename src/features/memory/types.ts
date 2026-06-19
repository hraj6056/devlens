export type MemoryGroup = {
  name: string;
  count: number;
  bytes: number;
};

/**
 * Deterministic analysis of a Chrome `.heapsnapshot` — stable UI model.
 * Sizes are **self size** (bytes the object owns directly). True retained size
 * needs a dominator tree; we keep the POC to a fast single pass and label sizes
 * honestly as self size.
 */
export type MemoryReport = {
  totalBytes: number;
  nodeCount: number;
  /** Heaviest node types (object, string, array, code, …) by self size. */
  heaviestTypes: MemoryGroup[];
  /** Heaviest object constructors by self size. */
  heaviestConstructors: MemoryGroup[];
  detachedNodeCount: number;
  detachedBytes: number;
  /** Strings whose identical value appears across many nodes (dedupe candidates). */
  duplicateStrings: MemoryGroup[];
  /** Human-readable leak/cost findings. */
  suspectedLeaks: string[];
};

/** Messages exchanged with the analyzer web worker. */
export type MemoryWorkerRequest = { text: string };
export type MemoryWorkerResponse = { report: MemoryReport } | { error: string };
