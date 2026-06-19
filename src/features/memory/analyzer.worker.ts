/// <reference lib="webworker" />
import { analyzeSnapshot, isHeapSnapshot } from "./analyzer";
import type { MemoryWorkerRequest, MemoryWorkerResponse } from "./types";

// Heap snapshots are often tens of MB — parse + analyze off the main thread.
const ctx = self as unknown as {
  postMessage: (message: MemoryWorkerResponse) => void;
  addEventListener: (type: "message", handler: (event: MessageEvent<MemoryWorkerRequest>) => void) => void;
};

ctx.addEventListener("message", (event) => {
  const { text } = event.data;
  try {
    const json: unknown = JSON.parse(text);
    if (!isHeapSnapshot(json)) {
      ctx.postMessage({ error: "That doesn't look like a Chrome .heapsnapshot (missing nodes/meta)." });
      return;
    }
    ctx.postMessage({ report: analyzeSnapshot(json) });
  } catch {
    ctx.postMessage({ error: "Could not parse the file as JSON." });
  }
});
