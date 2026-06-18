/**
 * Origin Private File System (OPFS) key→string store. Best for large payloads
 * (no quota prompts, fast, origin-private). Returns null / no-ops when OPFS is
 * unavailable so callers can fall back to another backend.
 */
function sanitize(key: string): string {
  return key.replace(/[^a-zA-Z0-9._-]/g, "_") + ".json";
}

export function opfsAvailable(): boolean {
  return typeof navigator !== "undefined" && typeof navigator.storage?.getDirectory === "function";
}

async function rootDir(): Promise<FileSystemDirectoryHandle> {
  return navigator.storage.getDirectory();
}

export const opfs = {
  get: async (key: string): Promise<string | null> => {
    try {
      const handle = await (await rootDir()).getFileHandle(sanitize(key));
      return await (await handle.getFile()).text();
    } catch {
      return null;
    }
  },
  set: async (key: string, value: string): Promise<void> => {
    const handle = await (await rootDir()).getFileHandle(sanitize(key), { create: true });
    const writable = await handle.createWritable();
    await writable.write(value);
    await writable.close();
  },
  del: async (key: string): Promise<void> => {
    try {
      await (await rootDir()).removeEntry(sanitize(key));
    } catch {
      // already gone
    }
  },
};
