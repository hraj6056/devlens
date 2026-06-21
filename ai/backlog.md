# DevLens — Backlog (remaining work only)

_Untracked. Completed work removed — see git history / `ai/decisions.md` for what shipped._

Shipped through **v1.5.2**: all of Phase 1–3 (axe-core + CDP coverage runner, CrUX field
data, OSV dep scan, bundlephobia sizes + alternatives, source-map linker + CLI endpoint,
CSS analyzer, Mozilla Observatory), the universal report archive + export, release purge,
dashboard/audit split, full UI consistency + arrangement pass, About guide, logo/favicon,
and a nonce-based strict CSP (Observatory grade A target).

---

## Deferred — Periodic / scheduled audits

Auto-fill dashboard trends without manual re-runs. Core constraint: audits use the user's
**BYOK key (browser localStorage)** + results persist in the browser — a server cron can't
reach either. Options:

- **A. GitHub Actions cron (fits):** extend the Pipeline's generated workflow with a
  `schedule:` trigger → Lighthouse runs in the user's own CI, free, no DevLens backend.
  (Overlaps with v2.2 below — do it there.)
- **B. Vercel Cron + KV (architectural shift):** cron route runs PageSpeed for a configured
  URL list with a server-side key, writes to Vercel KV/Postgres; dashboard reads it. Breaks
  BYOK purity + adds a DB/cost. Only if DevLens adopts accounts + server storage.

Recommendation: ship A as part of v2.2; consider B only on an accounts model.

---

# DevLens v2.0 — "Inside-Out Micro Intelligence Engine"

v1.x = Outside-In macro observatory (audits builds/assets/payloads/point-in-time memory).
v2.0 = Inside-Out: sit in the compile layer, intercept live React render loops, use the
user's repo as a decentralized telemetry pipeline. Invariants kept: **BYOK key privacy,
$0 always-on cloud bill, pure local/edge execution. No multi-tenant server storage.**

## Pillar 1 — Inside-Out Runtime Profiling (micro layer)
- Expand `/api/audit-runner`: `page.evaluateOnNewDocument` injects a low-overhead React
  Fiber instrumentation probe (React-Scan-style) before framework scripts run; collect
  component mount/commit/update cycles (count, duration, trigger reason).
- New `/audit` "Runtime Telemetry" tab: high-density matrix — component · render count ·
  accumulated duration · primary triggering reason (e.g. unstable prop refs).

## Pillar 2 — Programmatic CLI + GitOps "database" (shift-left)
- Extract headless runner + a11y scanner + bundle analyzer into `@devlens/cli` (npm).
  `npx @devlens/cli --url site.com --baseline` runs a local multi-pass profile.
- GitOps sync: CLI writes `.devlens/history/run_[ts].json` (repo = version-controlled DB).
- Browser File System Access API: dashboard reads `.devlens/history` from local disk →
  IndexedDB (no cloud). `/pipeline` gains a daily-cron workflow generator writing run data
  to the repo branch.

## Pillar 3 — Wasm compiler engine (edge layer)
- Compile a Rust parser (Oxc / Biome) to Wasm in a Web Worker; parse uploaded code locally.
- `/review` shows instant offline lints (un-memoized object props, missing list keys,
  hook smells) BEFORE any Gemini call; Gemini only for requested architectural refactors —
  saves tokens, zero-latency first pass.

## Milestones
- **2.1 Edge Wasm AST:** `@oxc-parser/binding-wasm32-wasi` in a worker; `/review` offline
  warnings before Gemini; File System folder picker.
- **2.2 Shift-Left release:** build `@devlens/cli`; `/pipeline` daily-cron workflow → repo
  history (covers the deferred periodic-audit item A).
- **2.3 Inside-Out telemetry:** Fiber lifecycle injection in `/api/audit-runner`; interactive
  fiber performance graphs in `/audit`.

## Commitment
No multi-tenant server storage. All monitoring data stays in the user's environment
(local/edge), preserving security + $0 always-on cost.

---

## Minor / known cosmetic
- Observatory: one remaining sub-test is `style-src 'unsafe-inline'` (inline style
  attributes from score rings / Recharts / React Flow / Mermaid can't be nonced without
  major rework). The `-20` script-unsafe deduction is already cleared.
- Vercel analytics script is blocked by `strict-dynamic` (not nonced) — pageview metrics
  only; non-critical. Could nonce it later if wanted.
