import type { HTTPRequest, Page } from "puppeteer-core";
import type { SessionConfig, SessionStep } from "@devlens/schema/session";
import type { BlockingCall, SessionLeakReport } from "@devlens/schema/runtime";
import { launchBrowser } from "./browser";
import { mapProfileToHotspots, type SampleNode } from "./memory-profiler";

/** 32 KB interval — match the load-time profiler so attribution fidelity is identical. */
const SAMPLING_INTERVAL = 32768;
/** A request slower than this (wall-clock) is flagged as a suspect blocking call. */
const SLOW_REQUEST_MS = 1000;
/** Per-kind cap so one chatty kind (e.g. cache-busted sync XHRs) can't bury the others. */
const MAX_PER_KIND = 15;

/** Promise-based delay (puppeteer dropped page.waitForTimeout). */
const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/**
 * Injected before any page script: patch sync XHR + observe long tasks into a global the
 * profiler reads after the loop. CDP can't flag sync-XHR directly, so we instrument it in-page.
 */
const DETECTOR_SCRIPT = `(() => {
  window.__DEVLENS__ = { blocking: [] };
  const push = (b) => { if (window.__DEVLENS__.blocking.length < 200) window.__DEVLENS__.blocking.push(b); };
  const open = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url, async) {
    this.__dl = { method: method, url: String(url), sync: async === false };
    return open.apply(this, arguments);
  };
  const send = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send = function () {
    const m = this.__dl;
    if (m && m.sync) {
      const t0 = performance.now();
      try { return send.apply(this, arguments); }
      finally { push({ kind: "sync-xhr", url: m.url, method: m.method, durationMs: performance.now() - t0 }); }
    }
    return send.apply(this, arguments);
  };
  try {
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) if (e.duration >= 50) push({ kind: "long-task", durationMs: e.duration });
    }).observe({ type: "longtask", buffered: true });
  } catch (e) {}
})();`;

async function runStep(page: Page, step: SessionStep): Promise<void> {
  switch (step.action) {
    case "click":
      await page.click(step.selector).catch(() => {});
      break;
    case "waitFor":
      await page.waitForSelector(step.selector, { timeout: step.timeoutMs }).catch(() => {});
      break;
    case "type":
      await page.type(step.selector, step.text).catch(() => {});
      break;
    case "scroll":
      await page
        .evaluate((sel) => {
          const el = sel ? document.querySelector(sel) : document.scrollingElement;
          el?.scrollTo?.(0, el.scrollHeight);
        }, step.selector)
        .catch(() => {});
      break;
    case "wait":
      await delay(step.ms);
      break;
  }
}

/** Dedupe + cap blocking events: collapse repeat sync-XHRs by URL, keep the worst long tasks. */
function summarizeBlocking(raw: BlockingCall[]): BlockingCall[] {
  const syncByUrl = new Map<string, BlockingCall>();
  const slowByUrl = new Map<string, BlockingCall>();
  const longTasks: BlockingCall[] = [];
  for (const b of raw) {
    if (b.kind === "sync-xhr") {
      const cur = syncByUrl.get(b.url ?? "");
      if (!cur || b.durationMs > cur.durationMs) syncByUrl.set(b.url ?? "", b);
    } else if (b.kind === "slow-request") {
      const cur = slowByUrl.get(b.url ?? "");
      if (!cur || b.durationMs > cur.durationMs) slowByUrl.set(b.url ?? "", b);
    } else {
      longTasks.push(b);
    }
  }
  longTasks.sort((a, b) => b.durationMs - a.durationMs);
  // Cap each kind independently so every detected kind surfaces (worst long tasks kept).
  return [
    ...[...syncByUrl.values()].slice(0, MAX_PER_KIND),
    ...[...slowByUrl.values()].slice(0, MAX_PER_KIND),
    ...longTasks.slice(0, MAX_PER_KIND),
  ];
}

/**
 * Interactive-session profiler with live detection. Navigates, baselines a GC, then samples
 * heap allocations across the interaction loop (replayed `iterations` times) while watching
 * the network + main thread. Captures three things:
 *   - memoryTimeline: retained heap (post-GC) after each iteration — a leak curve, not one number
 *   - hotspots: source-mapped allocations surviving the final GC — what leaked, and where
 *   - blockingCalls: sync XHR + long tasks (in-page) and slow requests (wall-clock) during the loop
 * Best-effort throughout: returns whatever it gathered (never throws), so it can't break a run.
 */
export async function runSessionAudit(session: SessionConfig): Promise<SessionLeakReport> {
  let browser: Awaited<ReturnType<typeof launchBrowser>> | null = null;
  const report: SessionLeakReport = {
    targetUrl: session.targetUrl,
    iterations: session.iterations,
    steps: session.steps.length,
    hotspots: [],
    memoryTimeline: [],
    blockingCalls: [],
  };
  try {
    browser = await launchBrowser();
    const page = await browser.newPage();
    await page.evaluateOnNewDocument(DETECTOR_SCRIPT);

    // Slow-request capture (node side): only count requests that fire during the loop.
    const slow: BlockingCall[] = [];
    const startedAt = new Map<string, number>();
    let recording = false;
    const onRequest = (req: HTTPRequest) => recording && startedAt.set(req.url(), Date.now());
    const onFinished = (req: HTTPRequest) => {
      const t0 = startedAt.get(req.url());
      if (recording && t0 !== undefined) {
        const durationMs = Date.now() - t0;
        if (durationMs >= SLOW_REQUEST_MS)
          slow.push({ kind: "slow-request", url: req.url(), method: req.method(), durationMs });
      }
    };
    page.on("request", onRequest);
    page.on("requestfinished", onFinished);
    page.on("requestfailed", onFinished);

    await page.goto(session.targetUrl, { waitUntil: "networkidle2", timeout: 30_000 });

    const cdp = await page.createCDPSession();
    await cdp.send("HeapProfiler.enable");
    await cdp.send("HeapProfiler.collectGarbage"); // baseline: isolate interaction-era allocations
    await cdp.send("HeapProfiler.startSampling", { samplingInterval: SAMPLING_INTERVAL });
    // Drop any load-time blocking events so the report reflects the interaction only.
    await page.evaluate(
      () => ((window as { __DEVLENS__?: { blocking: unknown[] } }).__DEVLENS__!.blocking = []),
    );
    recording = true;

    const timeline: number[] = [];
    for (let i = 0; i < session.iterations; i++) {
      for (const step of session.steps) {
        await runStep(page, step);
        await delay(session.settleMs);
      }
      // Retained-heap sample after a GC → a clean leak curve (not raw alloc sawtooth).
      try {
        await cdp.send("HeapProfiler.collectGarbage");
        const m = await page.metrics();
        if (typeof m.JSHeapUsedSize === "number") timeline.push(m.JSHeapUsedSize);
      } catch {
        /* skip this sample */
      }
    }
    recording = false;

    // Pull in-page detections (sync XHR + long tasks) and merge with node-side slow requests.
    const inPage = await page
      .evaluate(() => (window as { __DEVLENS__?: { blocking: BlockingCall[] } }).__DEVLENS__?.blocking ?? [])
      .catch(() => [] as BlockingCall[]);

    let head: SampleNode | undefined;
    try {
      await cdp.send("HeapProfiler.collectGarbage");
      const res = (await cdp.send("HeapProfiler.stopSampling")) as { profile?: { head?: SampleNode } };
      head = res.profile?.head;
    } finally {
      await cdp.detach().catch(() => {});
    }

    return {
      ...report,
      hotspots: await mapProfileToHotspots(head),
      memoryTimeline: timeline,
      blockingCalls: summarizeBlocking([...inPage, ...slow]),
    };
  } catch {
    return report;
  } finally {
    await browser?.close().catch(() => {});
  }
}
