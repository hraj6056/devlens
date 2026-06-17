# Roadmap

12-step plan. Status: ✅ done · 🟡 partial/mock · ⬜ not started.

| # | Step | Status | Notes |
| --- | --- | --- | --- |
| 1 | Project Foundation | ✅ | Next 16 + TS + Tailwind v4 + ESLint/Prettier + Husky + env mgmt + feature-first folders |
| 2 | UI Framework | 🟡 | Hand-rolled primitives + dashboard shell done. shadcn/ui not added (optional). |
| 3 | Audit Engine | ✅ | Zod URL+SSRF guard → `POST /api/audit` → PageSpeed service (stub when no key) → adapter → UI model. Verified end-to-end. |
| 4 | Performance Dashboard | ✅ | Dashboard now fed by live report via `useAudit` (TanStack mutation), loading skeleton + error state |
| 5 | Opportunities | ✅ | Built from Lighthouse opportunity audits in adapter (savings/priority/resources) |
| 6 | AI Analysis | ✅ | Gemini service over `AuditReport` → summary/problems/root-cause/impact/code/priority matrix. Stub when no key. Zod-validated model output. |
| 7 | Report History | ✅ | Zustand + persist (localStorage); list/search/view/re-run/delete/clear. One entry per target, latest wins. |
| 8 | Architecture Generator | ✅ | `/architecture` route. Feature prompt → requirements/folders/components/state/api/hooks/types/testing/perf. Shared Gemini client, stub when no key. |
| 9 | Frontend System Design | ✅ | `/system-design` route. Architecture/routing/caching/prefetch/pagination/boundaries/lazy/folders/data-flow/tradeoffs + Mermaid flowchart (lazy-loaded, graceful fallback). |
| 10 | React Code Review | ✅ | `/review` route. Paste component → score + findings (re-renders/memo/state/effects/deps/perf/a11y/maintainability) + improved version + explanation. |
| 11 | Bundle Analyzer | ✅ | `/bundle` route. Upload stats.json → local (in-browser) analysis: totals, vendor/app split, async chunks, largest assets/modules, duplicate packages, suggestions. |
| 12 | Deployment | ⬜ | Env, error boundaries, SEO, Vercel |

## Build order (chosen)

1. ✅ Foundation polish (deps + config + providers).
2. ✅ Audit Engine (Step 3) — dashboard real, stub-backed until PageSpeed key drops in.
3. ✅ AI Analysis (Step 6) — Gemini service over the normalized report, stub-backed until key.
4. ✅ Report History (Step 7) — persisted audits, list/search/view/re-run/delete.
5. ✅ Architecture Generator (Step 8) — `/architecture`, shared Gemini client.
6. ✅ System Design (Step 9) — `/system-design`, Mermaid diagram.
7. ✅ React Review (Step 10) — `/review`, score + improved version.
8. ✅ Bundle Analyzer (Step 11) — `/bundle`, local stats.json analysis.
9. ⬜ UI redesign pass (requested), then Step 12 Deployment. **NEXT.**

Don't pre-build later steps (YAGNI). See [`decisions.md`](./decisions.md).
