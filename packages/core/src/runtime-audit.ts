import { AxePuppeteer } from "@axe-core/puppeteer";
import type {
  AxeViolation,
  CoverageFile,
  CoverageSource,
  RuntimeAuditPayload,
} from "@devlens/schema/runtime";
import { SourceMapConsumer } from "source-map-js";
import { launchBrowser } from "./browser";
import { startHeapSampling, stopHeapSampling } from "./memory-profiler";
import { buildCoverageHeatmap } from "./coverage-heatmap";
import { loadSourceMap, sanitizeSourcePath } from "./source-map";

type Range = { start: number; end: number };
type CoverageEntry = { url: string; text: string; ranges: Range[] };

/** Largest contiguous span NOT covered by any used range — where dead code begins. */
function largestUnusedGap(total: number, used: Range[]): { start: number; size: number } {
  const sorted = [...used].sort((a, b) => a.start - b.start);
  let cursor = 0;
  let best = { start: 0, size: 0 };
  for (const r of sorted) {
    if (r.start > cursor) {
      const size = r.start - cursor;
      if (size > best.size) best = { start: cursor, size };
    }
    cursor = Math.max(cursor, r.end);
  }
  if (total > cursor && total - cursor > best.size) best = { start: cursor, size: total - cursor };
  return best;
}

/** Byte offset → 1-based line / 0-based column, the convention source maps use. */
function offsetToLineCol(text: string, offset: number): { line: number; column: number } {
  const pre = text.slice(0, offset);
  const lastNl = pre.lastIndexOf("\n");
  return { line: (pre.match(/\n/g)?.length ?? 0) + 1, column: offset - lastNl - 1 };
}

/**
 * Resolve a chunk offset back to original source via the chunk's sibling `.map`.
 * Best-effort: returns null if the map isn't served (e.g. prod without
 * productionBrowserSourceMaps) or anything fails. Never throws — never breaks the audit.
 */
async function resolveHotspot(
  chunkUrl: string,
  text: string,
  offset: number,
): Promise<CoverageSource | null> {
  try {
    const map = await loadSourceMap(chunkUrl);
    if (!map) return null;
    const { line, column } = offsetToLineCol(text, offset);
    const consumer = new SourceMapConsumer(map as ConstructorParameters<typeof SourceMapConsumer>[0]);
    const pos = consumer.originalPositionFor({ line, column });
    if (!pos.source) return null;
    return {
      file: sanitizeSourcePath(pos.source),
      line: pos.line ?? 0,
      column: pos.column ?? 0,
      name: pos.name ?? null,
    };
  } catch {
    return null;
  }
}

/** Per-file unused-byte profile from CDP JS+CSS coverage ranges (ranges are *used*). */
function profile(entries: CoverageEntry[]): CoverageFile[] {
  return entries
    .filter((e) => e.url.startsWith("http"))
    .map((e) => {
      const totalBytes = e.text.length;
      const usedBytes = e.ranges.reduce((acc, r) => acc + (r.end - r.start), 0);
      const unusedBytes = Math.max(0, totalBytes - usedBytes);
      return {
        url: e.url,
        totalBytes,
        unusedBytes,
        unusedPct: totalBytes > 0 ? +((unusedBytes / totalBytes) * 100).toFixed(1) : 0,
      };
    })
    .sort((a, b) => b.unusedBytes - a.unusedBytes);
}

/**
 * Ground-truth runtime audit of a URL via headless Chrome: real JS+CSS coverage,
 * a live-DOM a11y scan (axe), and heap metrics. When the chunks ship source maps
 * (local CI build with DEVLENS_SOURCEMAPS=1), the top JS hotspots are mapped back
 * to source file/line. Throws on failure (caller maps to an HTTP error). Shared by
 * the audit-runner route and @devlens/cli.
 */
export async function runRuntimeAudit(url: string): Promise<RuntimeAuditPayload> {
  let browser: Awaited<ReturnType<typeof launchBrowser>> | null = null;
  try {
    browser = await launchBrowser();
    const page = await browser.newPage();

    // Coverage + heap-allocation sampling must start before navigation, so they
    // capture the load + hydration sequence.
    const heapCdp = await startHeapSampling(page).catch(() => null);
    await Promise.all([
      page.coverage.startJSCoverage({ resetOnNavigation: false }),
      page.coverage.startCSSCoverage({ resetOnNavigation: false }),
    ]);

    await page.goto(url, { waitUntil: "networkidle2", timeout: 30_000 });

    // Accessibility scan on the live DOM (native @axe-core/puppeteer).
    const axe = await new AxePuppeteer(page).withTags(["wcag2a", "wcag2aa"]).analyze();

    const [jsCov, cssCov] = await Promise.all([
      page.coverage.stopJSCoverage(),
      page.coverage.stopCSSCoverage(),
    ]);
    const metrics = await page.metrics();
    // Forced GC + stop sampling → source-mapped load-time allocation hotspots.
    const memoryHotspots = heapCdp ? await stopHeapSampling(heapCdp) : [];

    const entries = [...(jsCov as CoverageEntry[]), ...(cssCov as CoverageEntry[])];
    const coverage = profile(entries).slice(0, 20);
    const totalBytes = coverage.reduce((n, c) => n + c.totalBytes, 0);
    const totalUnusedBytes = coverage.reduce((n, c) => n + c.unusedBytes, 0);

    // Source-map the biggest unused span of each JS chunk (best-effort). Try all
    // covered chunks, not just the largest — the biggest are often mapless framework
    // bundles, while the actionable app chunks resolve.
    const byUrl = new Map(entries.map((e) => [e.url, e]));
    await Promise.all(
      coverage
        .filter((c) => c.url.endsWith(".js") && c.unusedBytes > 0)
        .map(async (c) => {
          const entry = byUrl.get(c.url);
          if (!entry) return;
          const gap = largestUnusedGap(entry.text.length, entry.ranges);
          c.source = await resolveHotspot(c.url, entry.text, gap.start);
        }),
    );

    // DevTools-style line-level coverage (red/green over original source) — best-effort,
    // only resolves on the source-maps build. Uses the raw JS coverage entries (text+ranges).
    const coverageHeatmap = await buildCoverageHeatmap(jsCov as CoverageEntry[]).catch(() => []);

    const violations: AxeViolation[] = axe.violations.map((v) => ({
      id: v.id,
      impact: (v.impact ?? null) as AxeViolation["impact"],
      help: v.help,
      helpUrl: v.helpUrl,
      count: v.nodes.length,
      selectors: v.nodes
        .slice(0, 5)
        .map((n) => (Array.isArray(n.target) ? n.target.join(" ") : String(n.target))),
    }));

    return {
      url,
      accessibility: { violations, passes: axe.passes.length },
      coverage,
      totalUnusedBytes,
      totalBytes,
      heap: { jsHeapUsed: metrics.JSHeapUsedSize ?? 0, jsHeapTotal: metrics.JSHeapTotalSize ?? 0 },
      memoryHotspots,
      coverageHeatmap,
    };
  } finally {
    await browser?.close().catch(() => {});
  }
}
