import { AxePuppeteer } from "@axe-core/puppeteer";
import type { AxeViolation, CoverageFile, RuntimeAuditPayload } from "@devlens/schema/runtime";
import { launchBrowser } from "./browser";

type CoverageEntry = { url: string; text: string; ranges: { start: number; end: number }[] };

/** Per-file unused-byte profile from CDP JS+CSS coverage ranges. */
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
 * a live-DOM a11y scan (axe), and heap metrics. Throws on failure (caller maps to
 * an HTTP error). Shared by the audit-runner route and @devlens/cli.
 */
export async function runRuntimeAudit(url: string): Promise<RuntimeAuditPayload> {
  let browser: Awaited<ReturnType<typeof launchBrowser>> | null = null;
  try {
    browser = await launchBrowser();
    const page = await browser.newPage();

    // Coverage trackers must start before navigation.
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

    const coverage = profile([...(jsCov as CoverageEntry[]), ...(cssCov as CoverageEntry[])]);
    const totalBytes = coverage.reduce((n, c) => n + c.totalBytes, 0);
    const totalUnusedBytes = coverage.reduce((n, c) => n + c.unusedBytes, 0);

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
      coverage: coverage.slice(0, 20),
      totalUnusedBytes,
      totalBytes,
      heap: { jsHeapUsed: metrics.JSHeapUsedSize ?? 0, jsHeapTotal: metrics.JSHeapTotalSize ?? 0 },
    };
  } finally {
    await browser?.close().catch(() => {});
  }
}
