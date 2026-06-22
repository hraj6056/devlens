/// <reference lib="webworker" />
import { analyzeStats } from "@devlens/bundle";
import { statsSchema } from "@devlens/bundle";
import type { BundleWorkerRequest, BundleWorkerResponse } from "@devlens/bundle";

// Heavy work (parsing a possibly-multi-MB stats.json + analysis) runs here,
// off the main thread, so the UI never blocks.
const ctx = self as unknown as {
  postMessage: (message: BundleWorkerResponse) => void;
  addEventListener: (type: "message", handler: (event: MessageEvent<BundleWorkerRequest>) => void) => void;
};

ctx.addEventListener("message", (event) => {
  const { text } = event.data;
  try {
    const json: unknown = JSON.parse(text);
    const parsed = statsSchema.safeParse(json);
    if (!parsed.success || (!parsed.data.assets && !parsed.data.modules && !parsed.data.chunks)) {
      ctx.postMessage({ error: "That doesn't look like a webpack stats.json (no assets/chunks/modules)." });
      return;
    }
    ctx.postMessage({ report: analyzeStats(parsed.data) });
  } catch {
    ctx.postMessage({ error: "Could not parse the file as JSON." });
  }
});
