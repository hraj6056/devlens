import type { StateStorage } from "zustand/middleware";
import { idb } from "./idb";
import { opfs, opfsAvailable } from "./opfs";

/**
 * Adaptive persistence backend for zustand.
 * - Small payloads → localStorage (fast, synchronous).
 * - Large payloads → OPFS (Origin Private File System) when available,
 *   otherwise IndexedDB. A sentinel in localStorage records which backend
 *   holds the value so reads route correctly.
 */
const THRESHOLD_BYTES = 48 * 1024;
const OPFS_SENTINEL = "__opfs__";
const IDB_SENTINEL = "__idb__";

const hasIdb = () => typeof indexedDB !== "undefined";

export const adaptiveStorage: StateStorage = {
  getItem: async (name) => {
    if (typeof localStorage === "undefined") return null;
    const marker = localStorage.getItem(name);
    if (marker === OPFS_SENTINEL) return (await opfs.get(name)) ?? null;
    if (marker === IDB_SENTINEL && hasIdb()) return (await idb.get(name)) ?? null;
    return marker;
  },

  setItem: async (name, value) => {
    if (typeof localStorage === "undefined") return;

    if (value.length <= THRESHOLD_BYTES) {
      localStorage.setItem(name, value);
      await clearLarge(name);
      return;
    }

    // Large payload — prefer OPFS, fall back to IndexedDB, last resort localStorage.
    if (opfsAvailable()) {
      await opfs.set(name, value);
      localStorage.setItem(name, OPFS_SENTINEL);
      if (hasIdb()) await idb.del(name).catch(() => {});
    } else if (hasIdb()) {
      await idb.set(name, value);
      localStorage.setItem(name, IDB_SENTINEL);
    } else {
      localStorage.setItem(name, value);
    }
  },

  removeItem: async (name) => {
    if (typeof localStorage !== "undefined") localStorage.removeItem(name);
    await clearLarge(name);
  },
};

async function clearLarge(name: string): Promise<void> {
  if (opfsAvailable()) await opfs.del(name);
  if (hasIdb()) await idb.del(name).catch(() => {});
}
