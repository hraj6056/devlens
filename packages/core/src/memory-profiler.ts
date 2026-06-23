import type { CDPSession, Page } from "puppeteer-core";
import { SourceMapConsumer } from "source-map-js";
import type { MemoryHotspot } from "@devlens/schema/runtime";

/** 32 KB sampling interval — detailed enough to attribute allocations without tanking CI. */
const SAMPLING_INTERVAL = 32768;
/** Ignore frames retaining less than this post-GC (framework eval noise). */
const MIN_BYTES = 10 * 1024;
const MAP_FETCH_TIMEOUT = 4000;

type CallFrame = { functionName: string; url: string; lineNumber: number; columnNumber: number };
export type SampleNode = { callFrame: CallFrame; selfSize: number; children?: SampleNode[] };

/**
 * Start CDP sampling-heap profiling on a page (call before navigation). Returns the
 * session; pass it to stopHeapSampling after load. Allocation sampling (not snapshots)
 * keeps the call-frame stacks we need to map bytes back to source.
 */
export async function startHeapSampling(page: Page): Promise<CDPSession> {
  const cdp = await page.createCDPSession();
  await cdp.send("HeapProfiler.enable");
  await cdp.send("HeapProfiler.startSampling", { samplingInterval: SAMPLING_INTERVAL });
  return cdp;
}

/**
 * Force a GC (flush short-lived garbage — no --expose-gc needed for the CDP method),
 * stop sampling, then source-map the surviving allocation frames back to file:line.
 * Best-effort: returns [] if anything fails (e.g. no maps served). Never throws.
 */
export async function stopHeapSampling(cdp: CDPSession): Promise<MemoryHotspot[]> {
  let head: SampleNode | undefined;
  try {
    await cdp.send("HeapProfiler.collectGarbage");
    const res = (await cdp.send("HeapProfiler.stopSampling")) as { profile?: { head?: SampleNode } };
    head = res.profile?.head;
  } catch {
    return [];
  } finally {
    await cdp.detach().catch(() => {});
  }
  return mapProfileToHotspots(head);
}

/**
 * Aggregate a sampling-heap profile's surviving self-bytes by frame, then source-map the
 * heaviest back to file:line (best-effort, skipping webpack runtime noise). Shared by the
 * load-time profiler (stopHeapSampling) and the interactive-session profiler. Never throws.
 */
export async function mapProfileToHotspots(head: SampleNode | undefined): Promise<MemoryHotspot[]> {
  if (!head) return [];

  // Aggregate retained self-bytes by compiled frame location (a line can recur across stacks).
  const byFrame = new Map<string, { frame: CallFrame; bytes: number }>();
  const walk = (node: SampleNode | undefined) => {
    if (!node) return;
    const f = node.callFrame;
    if (node.selfSize > 0 && f.url.endsWith(".js")) {
      const key = `${f.url}:${f.lineNumber}:${f.columnNumber}`;
      const existing = byFrame.get(key);
      if (existing) existing.bytes += node.selfSize;
      else byFrame.set(key, { frame: f, bytes: node.selfSize });
    }
    node.children?.forEach(walk);
  };
  walk(head);

  const top = [...byFrame.values()]
    .filter((e) => e.bytes >= MIN_BYTES)
    .sort((a, b) => b.bytes - a.bytes)
    .slice(0, 20); // resolve extra; webpack-runtime frames get filtered out below

  const mapCache = new Map<string, unknown | null>();
  const hotspots: MemoryHotspot[] = [];
  for (const { frame, bytes } of top) {
    if (!mapCache.has(frame.url)) mapCache.set(frame.url, await fetchSourceMap(frame.url));
    const map = mapCache.get(frame.url);
    if (!map) continue;
    try {
      const consumer = new SourceMapConsumer(map as ConstructorParameters<typeof SourceMapConsumer>[0]);
      // CDP line/column are 0-indexed; source maps want a 1-indexed line, 0-indexed column.
      const pos = consumer.originalPositionFor({ line: frame.lineNumber + 1, column: frame.columnNumber });
      if (!pos.source) continue;
      // Skip webpack's own runtime/bootstrap pseudo-sources — real but not actionable.
      if (/(^|\/)webpack\/(bootstrap|runtime)/.test(pos.source)) continue;
      hotspots.push({
        file: pos.source,
        line: pos.line ?? 0,
        column: pos.column ?? 0,
        functionName: frame.functionName || pos.name || "(anonymous)",
        bytes,
      });
    } catch {
      // unparseable map / unmapped frame — skip
    }
  }
  return hotspots;
}

/** Fetch a chunk's sibling `.map` over HTTP (served only on the local CI source-maps build). */
async function fetchSourceMap(chunkUrl: string): Promise<unknown | null> {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), MAP_FETCH_TIMEOUT);
  try {
    const res = await fetch(`${chunkUrl}.map`, { signal: ac.signal });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
