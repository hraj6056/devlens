import { idb } from "./idb";
import { opfs, opfsAvailable } from "./opfs";

/**
 * Bump on any release whose persisted data shapes changed. A stored version
 * behind this triggers a one-time purge so users never run on stale/incompatible
 * local data.
 */
export const STORAGE_VERSION = 2;

const VERSION_KEY = "devlens-storage-version";
/** BYOK API keys survive purges — re-entering them is painful and they're user secrets. */
const KEEP_KEYS = new Set(["perflens-keys"]);
/** localStorage keys this app owns. */
const OWNED_PREFIXES = ["perflens-", "devlens-"];
/** Persisted stores that may have overflowed to OPFS / IndexedDB. */
const LARGE_STORE_NAMES = [
  "perflens-history",
  "devlens-analysis-cache-v2",
  "devlens-report-archive",
  "devlens-metrics-log",
  "devlens-tool-cache",
];

function ownedKeys(): string[] {
  if (typeof localStorage === "undefined") return [];
  return Object.keys(localStorage).filter(
    (k) => k !== VERSION_KEY && !KEEP_KEYS.has(k) && OWNED_PREFIXES.some((p) => k.startsWith(p)),
  );
}

/**
 * Wipe all DevLens-owned local data (localStorage + OPFS + IndexedDB), keeping
 * the user's API keys. Used by the release migration and the Settings reset.
 */
export async function purgeLocalData(): Promise<void> {
  if (typeof localStorage === "undefined") return;
  for (const key of ownedKeys()) localStorage.removeItem(key);
  if (opfsAvailable()) {
    for (const name of LARGE_STORE_NAMES) await opfs.del(name).catch(() => {});
  }
  if (typeof indexedDB !== "undefined") await idb.clear().catch(() => {});
}

/**
 * One-time, version-gated purge. If the stored version is behind, purge (keeping
 * keys) and bump it. Returns true only if real data was cleared (so the caller
 * can reload to drop already-hydrated in-memory state). New users: no-op, no reload.
 */
export async function runStorageMigration(): Promise<boolean> {
  if (typeof localStorage === "undefined") return false;
  const stored = Number(localStorage.getItem(VERSION_KEY) ?? "0");
  if (stored >= STORAGE_VERSION) return false;

  const hadData = ownedKeys().length > 0;
  await purgeLocalData();
  localStorage.setItem(VERSION_KEY, String(STORAGE_VERSION));
  return hadData;
}
