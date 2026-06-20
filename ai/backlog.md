# DevLens — Refined Integration PRD (v1.1 → v2.0)

_Corrected from the draft PRD. Fixes: SSRF, runtime config, axe usage, CORS realities,
keyless claims, no route rename, no memory regression. Untracked — not committed._

## Architecture invariants (must hold for every item)

1. **SSRF guard is mandatory** on any server route that loads a user URL. Reuse
   `auditUrlSchema` (blocks localhost / private / link-local / metadata). Non-negotiable —
   the draft's raw-`url` runner reopened this hole.
2. **Node serverless routes** must export `runtime="nodejs"`, `maxDuration` (≥60), and keep
   `serverExternalPackages` for chromium. Otherwise chromium won't launch / will time out.
3. **Browser cross-origin fetch is CORS-blocked.** Any "client-side fetch of a target site's
   CSS/HTML/headers" must go through our Node function, not the browser.
4. **Keep `/memory` and its `HeapProfiler.takeHeapSnapshot` analysis.** `page.metrics()` is
   heap *totals* only — not a replacement. No rename to `/runtime-profiler`.
5. **No new always-on backend cost.** Serverless stays request-triggered; everything else
   stays BYOK client-direct.

---

## Phase 1 — Ground-truth performance & a11y (P0)

### 1.1 `/api/audit-runner` — unified headless runner (NEW route, additive)

One Puppeteer page load → three signals: a11y, JS/CSS coverage, heap totals.
Does **not** replace `/api/heap-capture` (that stays for deep snapshots).

- **Runtime:** `runtime="nodejs"`, `maxDuration=60`, `dynamic="force-dynamic"`.
- **Input:** `{ url }` validated by `auditUrlSchema` (SSRF). Reuse the launch() helper from
  heap-capture (@sparticuz/chromium on Vercel, channel Chrome locally).
- **A11y:** use `@axe-core/puppeteer` (`new AxePuppeteer(page).withTags(['wcag2a','wcag2aa']).analyze()`).
  Do **not** hand-inject `axeCore.source` + call `canvasAxe.run` (draft bug — symbol undefined).
- **Coverage:** `page.coverage.startJSCoverage()/startCSSCoverage()` before `goto`, stop after;
  compute per-file `{ url, totalBytes, unusedBytes, unusedPct }` from ranges.
- **Heap totals:** `page.metrics()` → `{ jsHeapUsed, jsHeapTotal }` (lightweight; the deep
  retainer analysis stays on `/memory`).
- **Output:**
  ```ts
  interface RuntimeAuditPayload {
    accessibility: { violations: AxeViolation[]; passes: number };
    coverage: { url: string; totalBytes: number; unusedBytes: number; unusedPct: number }[];
    heap: { jsHeapUsed: number; jsHeapTotal: number };
  }
  ```
- **Errors:** map 400/403/timeout to clear messages; return report, never the raw page.

### 1.2 Audit UI — two new panels on `/`

- **Accessibility violations:** rule, impact (critical/serious/…), element selector, help URL,
  "how to fix". Beyond the Lighthouse a11y *score* → exact failing nodes.
- **Real coverage:** per-file unused-bytes table + total; contrast with the Lighthouse
  "unused JS" *estimate*. Gemini CTA: "split these routes / dynamic-import these modules".
- Both flow into the existing **ReportExport** (Markdown serializers).

### 1.3 CrUX — already shipped; close it out

The draft's "proxy intercepts 403" is a non-fix: 403 = API not enabled; a proxy changes nothing.
We already render the actionable config prompt. **Action: none beyond docs** — tell the user to
enable the Chrome UX Report API on the key's project. Mark CrUX done.

---

## Phase 2 — Structural diagnostics (P1)

### 2.1 OSV.dev dependency vulnerability scan → `/bundle` + `/pipeline`

- Extract deps from an uploaded `package.json` (or GitHub-fetched in `/pipeline` via PAT).
- `POST https://api.osv.dev/v1/querybatch` (batch), then `v1/vulns/{id}` for detail.
- **Verify CORS** for browser POST; if blocked, add a thin proxy in our function.
- UI: severity layout block below the bundle/package summary (id, severity, affected range, fix).

### 2.2 bundlephobia alternatives → `/bundle`

- `GET bundlephobia.com/api/size?package=<name>` per heavy dep.
- **CORS likely blocked + unofficial/flaky** → route through our function, cache, best-effort
  (degrade silently on failure).
- UI table: `Package | Current | Suggested alt | Est. gain` (e.g. moment → dayjs −285 KB).

### 2.3 source-map linker → pair with COVERAGE, not heap

- Accept uploaded `.map` files in the bundle worker.
- Remap **coverage ranges** (1.1) and error stacks to original `file:line`. Heap node names are
  constructor labels, not source positions — do **not** claim heap-frame remapping.

---

## Phase 3 — Specialized polish (P3)

### 3.1 @projectwallace/css-analyzer → `/` advanced sub-tab

- Pure JS analyzer, but the target's CSS must be **fetched server-side** (CORS). Pull linked
  stylesheets in `/api/audit-runner` (we already have the page), pass text to the analyzer.
- Output: specificity graph, selector duplication, complexity.

### 3.2 Security pre-flight → `/`

- **Mozilla Observatory:** free, keyless JSON API — headers/TLS grade. Good fit.
- **Google Safe Browsing:** **requires an API key** (draft's "keyless" is wrong). Make it BYOK
  (reuse Google key, separate API enable) or drop. Lower priority — generic network metadata.

---

## Corrected priority matrix

| Integration | Context | Footprint | Priority | Corrected note |
| --- | --- | --- | --- | --- |
| CDP coverage | Puppeteer (new runner) | +exec time | P0 | SSRF + runtime config required |
| axe-core | Puppeteer (new runner) | low | P0 | `@axe-core/puppeteer`, not `canvasAxe` |
| CrUX failover | client | none | done | no proxy; just enable the API |
| OSV.dev | free API | ~0 | P1 | verify CORS; querybatch |
| source-map linker | client worker | medium | P1 | bind to coverage, not heap |
| bundlephobia | free API | ~0 | P1 | CORS → proxy; best-effort |
| css-analyzer | server fetch + client parse | low | P3 | CSS via function (CORS) |
| Observatory | free keyless API | ~0 | P3 | keep |
| Safe Browsing | needs key | ~0 | P3 | BYOK, not keyless |

## Build order
P0 runner (SSRF-guarded, additive) → audit a11y + coverage panels → P1 OSV + bundlephobia +
source-map → P3 css-analyzer + Observatory. Each: feature branch, tests for pure logic,
Lighthouse gate, per-phase merge.

---

# Dashboard / Audit separation (PRD addition)

## Problem
Today `/` is both the **audit task** (URL form → run → results + AI panel) and the de-facto
landing. There is no real **dashboard** — no cross-report overview, trends, or activity. As the
report archive now captures every tool's output, we have the data to power a true overview.

## Proposal
Split into two routes:
- **`/` = Dashboard** (overview / charts / metrics, read-only — no audit form).
- **`/audit` = Audit workspace** (the current URL form + run + scores + CWV + opportunities +
  render-blocking + CrUX + AI analysis). Move existing `audit-workspace` + `AiAnalysisPanel` here.
- Nav: add **Audit** under Analyze; **Dashboard** stays the home/overview. "New audit" CTA →
  `/audit`. Onboarding samples live on `/audit`.

Data sources already available (no new fetch): `useReportArchive` (all reports), `useHistoryStore`
(full audit reports incl. scores/CWV/diagnostics), `useUsageStore` (Gemini tokens/calls/budget),
`useKeysStore` (engine status). All client-side; dashboard stays static + instant.

## Dashboard metrics (what we can show)

### Top KPI row (counts/at-a-glance)
- Reports saved (total) · audits run · last activity time.
- Latest performance score (most recent audit) + delta vs previous run.
- Engine status: PageSpeed / Gemini / GitHub key connected (good/bad pills).
- Gemini usage: tokens used vs budget (progress), calls.

### Trends (time series, from archived audits per URL — Recharts, already a dep)
- **Lighthouse score trend** — performance/accessibility/best-practices/SEO over time.
- **Core Web Vitals trend** — LCP, INP, CLS, FCP, TTFB per run.
- **Field vs lab** — CrUX p75 vs Lighthouse value, where field data exists.
- **JS cost trend** — bootup time, main-thread work, unused JS across audits.
- **Bundle trend** — total bytes, vendor/app ratio, async-chunk count over uploads.
- **Memory trend** — heap self-size, detached-node count over snapshots.

### Distributions / breakdowns
- Reports by kind (donut: audit/ai/architecture/system-design/review/bundle/memory).
- Reports over time (bar by day/week).
- Score distribution across tracked URLs (histogram or per-URL scorecards).

### Insight rollups (aggregate across reports)
- Most common Lighthouse opportunities (frequency + total estimated savings).
- Most common a11y violations (once axe-core P0 lands).
- Recurring AI insight categories (Bundle/Images/Caching…) and severities.
- Open vulnerabilities count (once OSV.dev P1 lands).

### Activity & shortcuts
- Recent reports feed (last ~8 across all tools, with kind tag + open).
- Per-URL scorecards: latest 4 category scores + CWV status per tracked site.
- Quick actions: New audit, Review code, Capture memory, etc.

## Scope notes
- Pure presentation over existing stores; no backend, no new keys.
- Trends need ≥2 archived runs for a URL — empty states until data accrues.
- Keep `/audit` URL stable for the "New audit" CTA and onboarding deep-links.
- Charts already use Recharts (audit timeline) — reuse styling.

## Effort
Medium: new `/` dashboard composition + `/audit` route move + nav update + ~6 chart widgets
reading archive/history/usage. No model/API changes.

---

# Periodic / scheduled audits (deferred — revisit later)

## Goal
Auto-fill dashboard trends over time without the user manually re-running audits —
"continuous monitoring observatory."

## Core constraint
Audits use the user's **BYOK PageSpeed key (browser localStorage)** and results persist in
**browser localStorage**. A server cron has no access to either. So true unattended monitoring
needs **server-stored keys + a results DB** → a shift away from the static/BYOK model.

## Options

### A. GitHub Pipeline cron — best fit, no architectural shift
- Extend the workflow the Pipeline already generates with a `schedule:` trigger:
  ```yaml
  on:
    schedule:
      - cron: "0 6 * * *"   # daily
  ```
- Lighthouse runs periodically in the **user's own CI** (treosh/lighthouse-ci-action), free,
  no DevLens backend, no key on our server. Results live in their GitHub (artifacts / LHCI).
- Optional: a "monitoring" preset in `/pipeline` that adds schedule + asserts + (later) posts
  results back to a DevLens ingest endpoint.

### B. Vercel Cron + server key + KV — true SaaS monitoring (architectural shift)
- `app/api/cron/audit/route.ts` (or `vercel.json` crons) runs PageSpeed for a configured URL
  list using a **server-side key** (env or stored), writes results to **Vercel KV / Postgres**;
  dashboard reads from there instead of (or alongside) localStorage.
- Costs: breaks BYOK purity, adds a DB, needs Vercel Pro (Hobby cron is limited/daily), and a
  server-held key. Real product feature — deliberate change.

### C. Client interval while tab open — cheap, weak
- `setInterval` re-runs audits while the dashboard tab is open. Not serverless; only while open.
  Marginal value.

## Recommendation
Start with **A (GitHub cron)** — periodic, zero backend, fits the model. Consider **B** only if
DevLens moves to an accounts + server-storage model. Revisit when prioritized.
