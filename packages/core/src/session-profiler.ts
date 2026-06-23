import type { Page } from "puppeteer-core";
import type { SessionConfig, SessionStep } from "@devlens/schema/session";
import type { SessionLeakReport } from "@devlens/schema/runtime";
import { launchBrowser } from "./browser";
import { mapProfileToHotspots, type SampleNode } from "./memory-profiler";

/** 32 KB interval — match the load-time profiler so attribution fidelity is identical. */
const SAMPLING_INTERVAL = 32768;

/** Promise-based delay (puppeteer dropped page.waitForTimeout). */
const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Execute one declarative step. Missing selectors are swallowed so one flaky step
 *  doesn't abort the whole leak run — a leak surfaces over many iterations regardless. */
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

/**
 * Interactive-session leak profiler. Navigates, takes a baseline GC, then samples heap
 * allocations *only across the interaction loop* (replayed `iterations` times). A final
 * forced GC flushes transient garbage, so the surviving sampled allocations are what the
 * interaction leaked — un-cleared listeners, dangling timers, retained closures. Source-maps
 * the survivors via the shared mapper. Best-effort: returns an empty hotspot list (not a
 * throw) if CDP/sampling/source-maps are unavailable, so it never breaks the run.
 */
export async function runSessionAudit(session: SessionConfig): Promise<SessionLeakReport> {
  let browser: Awaited<ReturnType<typeof launchBrowser>> | null = null;
  const empty: SessionLeakReport = {
    targetUrl: session.targetUrl,
    iterations: session.iterations,
    steps: session.steps.length,
    hotspots: [],
  };
  try {
    browser = await launchBrowser();
    const page = await browser.newPage();
    await page.goto(session.targetUrl, { waitUntil: "networkidle2", timeout: 30_000 });

    const cdp = await page.createCDPSession();
    await cdp.send("HeapProfiler.enable");
    // Baseline GC *before* sampling so we isolate interaction-era allocations from load.
    await cdp.send("HeapProfiler.collectGarbage");
    await cdp.send("HeapProfiler.startSampling", { samplingInterval: SAMPLING_INTERVAL });

    for (let i = 0; i < session.iterations; i++) {
      for (const step of session.steps) {
        await runStep(page, step);
        await delay(session.settleMs);
      }
    }

    let head: SampleNode | undefined;
    try {
      // Final GC drops transient DOM/JS — what remains sampled is the compounding leak.
      await cdp.send("HeapProfiler.collectGarbage");
      const res = (await cdp.send("HeapProfiler.stopSampling")) as { profile?: { head?: SampleNode } };
      head = res.profile?.head;
    } finally {
      await cdp.detach().catch(() => {});
    }

    return { ...empty, hotspots: await mapProfileToHotspots(head) };
  } catch {
    return empty;
  } finally {
    await browser?.close().catch(() => {});
  }
}
