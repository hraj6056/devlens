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

---

# UI consistency + declutter pass (PLAN — approve before applying)

## Problems (from review)
1. **Clutter** — pages cram competing elements; weak hierarchy/whitespace.
2. **Inconsistency** — two paddings (`px-4..lg:px-10` vs `px-3..lg:px-8`); max-widths vary
   (3xl/4xl/5xl/6xl), set sometimes on the page, sometimes inside the feature component
   (double-wrapped); duplicate titles (page title + identical first-panel title on
   Bundle/Memory/Reports/Architecture).
3. **Too many clicks** — single-page-flow principle not followed everywhere.

## The standard (one source of truth)
- **`PageContainer`** (`src/components/dashboard/page-container.tsx`, scaffolded):
  fixed padding `px-4 py-6 sm:px-6 sm:py-8 lg:px-10`, vertical rhythm `space-y-5 sm:space-y-6`,
  and `size`: `default` = `max-w-4xl`, `wide` = `max-w-6xl`. Pages set only `size`.
- Every page uses it; **remove all per-component `mx-auto max-w-* space-y-*` wrappers**
  (audit-workspace, architecture, system-design, review, bundle, memory, pipeline, dep-scan,
  reports, settings) so width/rhythm live in exactly one place.
- **Width map:** wide → Dashboard, Audit, Code Review (needs room). default → everything else.

## Declutter rules
- **Kill duplicate titles:** the page `<AppShell title>` is the H1; the feature's first panel
  must not repeat it. Rename/remove leading panels titled the same as the page
  (Bundle/Memory/Reports/Architecture/System Design/Pipeline).
- Consistent `SectionPanel` use: one eyebrow + title per panel; no stacked headers.
- More breathing room: standard gap between panels (`space-y-6`), consistent tile padding.
- Inputs/result areas: one clear primary action per panel; secondary actions quiet/outline.

## Fewer clicks
- Surface primary action without nesting (e.g., audit URL + Run visible first; samples inline).
- Prefer progressive disclosure (existing expand drawers) over separate pages/modals.
- Avoid redundant confirm steps except destructive ones (reset already two-click).

## Rollout (one feature branch, per-page, verify each)
1. Apply `PageContainer` to all 10 routes; strip inner wrappers.
2. Remove duplicate titles.
3. Spacing/hierarchy polish per page.
4. Lighthouse + visual check each page (light + dark); keep parity.

## Not doing (unless asked)
- New color theme / new aesthetic / new shell. This is consistency + declutter only.

---

# Page-by-page inventory + arrangement plan (review before building)

Format: **Items** (what the page provides) · **Now** (current placement) · **Issue** · **Proposed**.

## `/` Dashboard  (wide)
- **Items:** KPI row (4) · Engines · Lighthouse trend · CWV trend · Reports-by-type · Recent activity.
- **Now:** KPI grid → Engines panel → 2-col trends → 2-col (distribution + recent). Empty state when no data.
- **Issue:** Mostly OK. Engines is a whole panel for 3 pills (heavy). Trends dominate even with 1 URL.
- **Proposed:** Fold Engines into the KPI row (compact pills, not a panel). Keep trends 2-col; collapse to 1-col on no-trend. Recent activity gets more room.

## `/audit` Audit  (wide)  ← main complaint
- **Items:** Audit hero+form · score rings · Core Web Vitals · Performance timeline · Opportunities · CrUX field data · Render-blocking · **AI Analysis** · **Runtime Scan**.
- **Now:** 2-col grid — left = AuditWorkspace (everything), right = narrow AI Analysis (300–360px). RuntimeScan full-width BELOW the grid.
- **Issue:** Audit takes ~75% width; **AI Analysis cramped in a narrow rail**; **Runtime Scan stranded at the bottom**, reads as an afterthought. Three peer capabilities, unequal weight.
- **Proposed:** Make them **peers**. Option A (tabs): one target/URL bar at top, then tabs `Lighthouse | AI Analysis | Runtime` — each full-width, one focus at a time (fewer clicks to read each). Option B (stacked sections): full-width AuditWorkspace → full-width AI Analysis → full-width Runtime, equal weight, no narrow rail. Recommend **A (tabs)** — declutters, gives each equal focus.

## `/architecture` Architecture  (default)
- **Items:** Prompt form · Requirements · Folder structure · Component graph (React Flow) + node list · State · API layer · Hooks · Types · Testing · Performance · export.
- **Now:** Single column, ~10 stacked SectionPanels.
- **Issue:** Long scroll; graph (the star) buried mid-list; many small list panels create clutter.
- **Proposed:** Lead with the **graph** right after generate; group the text sections into a compact 2-col grid (Requirements/State/API/Hooks/Types/Testing/Perf as paired tiles), folder structure collapsible.

## `/system-design` System Design  (default)
- **Items:** Prompt form · Architecture · Mermaid diagram · Routing · Caching · Prefetching · Pagination · Error boundaries · Lazy loading · Folder structure · Data flow · Tradeoffs · export.
- **Now:** Single column, ~12 stacked panels.
- **Issue:** Very long scroll; 6 single-line list panels (routing/caching/…) each as its own panel = max clutter.
- **Proposed:** Diagram first; consolidate the 6 strategy lists into one 2–3-col "Strategies" grid; tradeoffs + data flow below.

## `/review` Code Review  (wide)
- **Items:** Multi-file editor (tabs) · score · findings · diff (inline/split toggle) · explanation · export.
- **Now:** Single column; editor → score → findings → diff → explanation.
- **Issue:** Reasonable. Findings + diff both large; lots of vertical travel between a finding and its code.
- **Proposed:** After review, 2-col on wide: findings (left) + diff (right, sticky), so a finding sits beside the code. Score/summary as a compact header strip.

## `/bundle` Bundle Analyzer  (default→wide?)
- **Items:** stats.json upload + analysis (overview, suggestions, duplicates, largest assets/modules) · **Dependency Security (OSV)** · exports.
- **Now:** BundleAnalyzer (own max-w-4xl) then DepScan stacked; page also wraps max-w-4xl (double).
- **Issue:** Two distinct tools stacked with duplicate "Bundle Analyzer" title (page + panel). Double max-width wrapper.
- **Proposed:** One page title; tabs or clear section split `Bundle | Dependencies`. Remove duplicate panel title + double wrapper.

## `/memory` Memory Snapshot  (default)
- **Items:** capture (live/upload/script) · overview · findings · heaviest types · constructors · duplicate strings · AI explanation · export.
- **Now:** Single column; capture panel → results panels → AI panel.
- **Issue:** Duplicate title (page "Memory Snapshot" + panel "Memory Snapshot"). Heaviest types + constructors already 2-col (good).
- **Proposed:** Drop duplicate title; keep capture compact at top; results grid.

## `/pipeline` GitHub Pipeline  (default)
- **Items:** Repo select · open PRs · CI workflow generator (+ optional lighthouserc).
- **Now:** Stacked panels; KeysRequired when no token.
- **Issue:** Fine; workflow generator is long. Minor.
- **Proposed:** Keep; ensure consistent width/padding.

## `/reports` Report History  (default)
- **Items:** search · kind filter · entry list (view/re-run/preview/export/delete).
- **Now:** page title "Report History" + panel title "Report History" (duplicate). max-w-3xl (narrower than others).
- **Issue:** Duplicate title; inconsistent width (3xl vs 4xl elsewhere).
- **Proposed:** Drop panel title; standard width.

## `/settings` Settings  (default)
- **Items:** API keys form · AI usage · Reset local data · About.
- **Now:** 4 stacked panels, max-w-3xl.
- **Issue:** Width inconsistent (3xl). Otherwise clean.
- **Proposed:** Standard width; keep order.

## Cross-cutting
- Apply `PageContainer` (one padding/width/rhythm); strip per-component wrappers.
- Remove every duplicate page/panel title.
- Where a page hosts ≥2 peer tools (audit, bundle), use **tabs** so each gets full width + one-click focus (addresses "audit takes full focus" + "multiple-clicks" concerns).

---

# Refinements (approved) + execution order

### Audit tabs
- shadcn/ui `Tabs`; persist active tab in a **`?tab=` query param** (refresh/share-safe).
- Single target/URL bar above tabs `Lighthouse | AI Analysis | Runtime`.
- NOTE: a Tabs primitive must be added to `components/ui/` (not present yet) — Base UI based.

### Architecture / System Design grid
- Diagram (React Flow / Mermaid) **full-width ABOVE** the grid — it's the hook.
- Text lists: adaptive `grid-cols-1 md:grid-cols-2 lg:grid-cols-3`; content density drives columns, not a fixed count. On `default` width cap at 2-col so text stays readable.

### Code Review sticky diff
- Desktop `lg`: 2-col, Diff/editor `sticky top-20` so findings stay accessible while scrolling code.
- Mobile/tablet: `flex-col`, findings above editor (2-col split unusable on small screens).

### Inner-wrapper trap (height)
- CodeMirror + React Flow need explicit height. When stripping `mx-auto max-w-*`, keep their
  height containers; ensure PageContainer rhythm allows `flex-1` growth without parent overflow.

### Standard EmptyState component
- New `EmptyState` (icon + title + sub + primary action link). Use on Dashboard + Reports (+ any
  no-data view) so empty ≠ broken. Lucide icon (Inbox/Search), CTA → relevant tool.

### Execution order (safety-first)
1. **Foundation:** PageContainer (done) → apply to `/settings` first (simplest), verify.
2. **Wide routes:** `/audit` (tabs) + `/review` (sticky diff) — validates `wide` + complex layouts.
3. **Data routes:** `/bundle`, `/memory`, `/reports` — remove duplicate titles.
4. **Generative routes:** `/architecture`, `/system-design` — grid refactor.
5. **Dashboard `/`** last — EmptyState + fold Engines into KPI row.
- Each step: typecheck/lint/knip + Lighthouse (light+dark) before moving on; one feature branch.
