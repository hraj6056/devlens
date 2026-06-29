# Roadmap

Two tracks, both complete. Status: ✅ done · 🟡 partial · ⬜ not started.

## Track 1 — original 12-step build (✅ all done)

| # | Step | Status | Notes |
| --- | --- | --- | --- |
| 1 | Project Foundation | ✅ | Next 16 + TS + Tailwind v4 + ESLint/Prettier + Husky + feature-first folders |
| 2 | UI Framework | ✅ | shadcn/ui (`@base-ui/react`) primitives + dashboard shell |
| 3 | Audit Engine | ✅ | `auditUrlSchema` (SSRF guard) → PageSpeed (client-direct) → adapter → `AuditReport` |
| 4 | Performance Dashboard | ✅ | Derived report (url+strategy+history), Recharts vitals timeline |
| 5 | Opportunities | ✅ | Built from Lighthouse opportunity audits (savings/priority/resources) |
| 6 | AI Analysis | ✅ | Gemini over `AuditReport` → structured insight cards (see Track 2 / Phase 4) |
| 7 | Report History | ✅ | Zustand + adaptive persist; list/search/view/re-run/delete/clear |
| 8 | Architecture Generator | ✅ | `/architecture`; component graph → React Flow (Phase 5) |
| 9 | System Design | ✅ | `/system-design`; design doc + Mermaid flowchart (lazy, strict) |
| 10 | React Code Review | ✅ | `/review`; score + findings + split-screen diff (Phase 6) |
| 11 | Bundle Analyzer | ✅ | `/bundle`; in-browser `stats.json` analysis, web worker for heavy parse |
| 12 | Deployment | ✅ | Deployed to Vercel; metadata, theme, analytics, Lighthouse gate |

## Track 2 — DevLens rebrand/build (7 phases, ✅ all done)

The rebrand spec (zinc+blue theme, Geist, Vercel/Linear aesthetic, BYOK client-direct, no backend). Executed on feature branches, merged per phase.

| Phase | Scope | Status |
| --- | --- | --- |
| 1 | Theme + app shell — light/dark (`next-themes`), Geist, design tokens, shell/sidebar | ✅ |
| 2 | Nav restructure + engine-status (red/green key state) + BYOK gating | ✅ |
| 3 | One-click onboarding — real pre-cached sample audits, no key (`samples.ts`) | ✅ |
| 4 | Structured AI insight cards — `AiInsight` (problem+fix+code), expand drawers | ✅ |
| 5 | Architecture → React Flow node graph (`@xyflow/react`, `kind`+`dependsOn`) | ✅ |
| 6 | Code Review → split-screen diff (LCS line-diff, original→improved) | ✅ |
| 7 | GitHub Pipeline — real BYOK GitHub integration + CI workflow generator | ✅ |

## What changed vs the original plan

- **Backend removed.** Early steps used `app/api/*` route handlers + `src/lib/env.ts`. The app is now **fully static / BYOK client-direct** — browser → Google/GitHub with keys in `localStorage`. No server, no secrets in env.
- **Rebrand** PerfLens AI → **DevLens**; repo `github.com/hraj6056/devlens`.

## Track 3 — exploration (in progress)

| Item | Status | Notes |
| --- | --- | --- |
| Interactive audit — Vercel Workflow SDK (`workflow`) | 🟡 | Prototype. `src/features/audit/workflow/audit-workflow.ts` (`"use workflow"` + `"use step"`) orchestrates the real headless audit as durable/retryable/observable steps; trigger at `POST /api/audit/workflow`. `withWorkflow` wired in `next.config.ts`; build emits the manifest + `/.well-known/workflow/v1/*` routes. **Not wired into the UI yet.** |

**Why this exists.** Studio is read-only — it renders committed `.devlens/history` ledgers but can't *trigger* a run. The Workflow SDK is the missing durable backend: a "Run audit" button → workflow → streamed step status → results, with retries/resume for the 30 s–min headless job. Browser work runs on the existing `@sparticuz/chromium` runtime (same as `/api/audit-runner`), so it's real, not stubbed.

**Verdict (learned in prod): the Workflow SDK is the WRONG tool for a heavy synchronous browser audit.** Prod logs showed `/.well-known/workflow/v1/flow` timing out at 300s (504) with `[Workflow] Workflow replay exceeded timeout { timeoutMs: 240000 }`. The SDK *replays* the workflow function to drive steps; a 30–40s headless-chromium audit inside that replay blows past the 240s replay budget + 300s function limit. Bumping the step's `maxDuration` (tried) doesn't help — the orchestrator (`/flow`), not the step, is the wall. **The UI "Run audit" now calls `/api/audit-runner` directly** (proven: Node runtime, `maxDuration:60`, `@sparticuz/chromium`, `auditUrlSchema` SSRF guard) — synchronous, no replay. Studio is interactive via that route, not the workflow.

**Where the Workflow SDK still fits:** short steps + long waits — the remediation *agent* (explain → open PR → `sleep` poll CI → refine), not a single long browser call. The prototype files stay as the shape for that. `withWorkflow` + the `/.well-known/workflow/*` routes remain but are inert (nothing triggers them).

**Next to productionize.** (1) Validate `url` through `auditUrlSchema` (SSRF) — prototype does a coarse https check. (2) Persist the result to the ledger + a status store. (3) Live per-step observability panel (the SDK exposes it). (4) Extend the workflow with analyze + Gemini-explain steps (currently CLI-only) for a full on-demand report. (5) Remediation *agent* workflow (explain → fix → `sleep` poll CI → refine) — the SDK's headline durable-agent use case.

> Note: the "Backend removed / fully static" line above predates the CDP audit work — `/api/audit-runner`, `/api/heap-capture`, and now the workflow routes are server-side (browser-bound; can't run client-direct). BYOK stays client-direct for the Google/GitHub/Gemini calls.

## Standing rules

- Feature branches (no direct push to `main`); merge per phase.
- Production-build Lighthouse desktop+mobile before every push.
- No auto-deploy — deploy only when asked.

See [`decisions.md`](./decisions.md) for the why behind each.
