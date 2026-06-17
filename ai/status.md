
# Build Status

_Last updated: 2026-06-17_

## Summary

PerfLens AI = AI-powered frontend platform. Modules share one AI engine: Website Audit (MVP), AI Architecture, React Review, Bundle Analyzer.

Foundation + Audit Engine complete. The dashboard now renders from a **real audit pipeline** (PageSpeed → adapter → UI model), backed by stub data until a PageSpeed key is provisioned. No AI or persistence yet.

## Done

- **Next 16.2.9 + React 19 + Tailwind v4** scaffold, Turbopack root pinned.
- **Dashboard shell** — sidebar, header, app-shell (`src/components/dashboard/`).
- **Audit page** (`app/page.tsx`) — scores, Core Web Vitals, opportunities, AI panel, report history. All from `src/features/audit/data.ts` (mock).
- **UI primitives** — MetricRing, BarList, SectionPanel, StatusPill.
- **Foundation polish:**
  - Deps: zod, @tanstack/react-query, zustand, recharts, prettier (+tailwind plugin), husky, lint-staged.
  - `src/lib/env.ts` — Zod-validated env, keys optional, `requireEnv()` helper.
  - `src/components/providers.tsx` — TanStack Query provider, wired in `app/layout.tsx`.
  - `src/store/ui-store.ts` — Zustand UI store (theme, sidebar).
  - Config: `.prettierrc.json`, `.prettierignore`, `.env.example`, `.husky/pre-commit`, lint-staged.
  - Scripts: `dev`, `build`, `start`, `lint`, `format`, `format:check`, `typecheck`, `prepare`.
  - Verified: typecheck ✅ lint ✅ format ✅.
- **Docs:** `CLAUDE.md` (imports `AGENTS.md`), `.claude/skills/` (react-best-practices, software-engineering).

## Audit Engine (Step 3) — done

- `src/features/audit/schema.ts` — Zod: `auditUrlSchema` (http/https + SSRF guard, auto-prepends https), `auditRequestSchema`, permissive `pageSpeedResponseSchema`.
- `src/features/audit/adapter.ts` — pure `normalizePageSpeed(raw, ctx)` → `AuditReport`.
- `src/features/audit/api/pagespeed.ts` — server-only `fetchAuditReport`; stub when no key, live fetch + 60s timeout + `AuditError` otherwise.
- `app/api/audit/route.ts` — `POST` validate → service → JSON; 400/429/502/504 paths.
- `src/features/audit/hooks/use-audit.ts` — TanStack `useMutation` → `POST /api/audit`.
- `src/features/audit/components/audit-workspace.tsx` — client UI: form, auto-run on mount, skeleton, error, source badge.
- Verified: typecheck/lint/build clean; endpoint returns stub report, blocks SSRF, rejects bad body/empty URL, passes strategy.

## AI Analysis (Step 6) — done

- `src/features/ai/` feature: `types.ts`, `schema.ts` (request = report, Zod-validated model output), `prompt.ts` (Role/Context/Metrics/Diagnostics/Opportunities/Output), `data.ts` (deterministic stub), `api/gemini.ts` (server-only, stub when no key, live REST + 45s timeout + JSON parse + Zod validate), `hooks/use-analysis.ts`, `components/ai-analysis-panel.tsx`.
- `app/api/analyze/route.ts` — `POST { report }` validate → analyze → JSON.
- Cross-island sharing: `src/features/audit/store.ts` (Zustand) holds the current report; `AuditWorkspace` publishes, `AiAnalysisPanel` consumes + auto-analyzes on new report.
- Verified: stub analysis derived from report; bad report/JSON → 400.

## Layout cleanup (per request)

- Removed Roadmap block + unbuilt nav items (Architecture, Review) from sidebar; deleted unused `src/features/platform`.
- Replaced static AI panel with live `AiAnalysisPanel`; Report History + Settings now show honest states instead of fake data.

## Report History (Step 7) — done

- `src/features/history/` feature: `types.ts`, `store.ts` (Zustand + `persist` middleware → localStorage `perflens-history`, max 50, one entry per url+strategy), `components/report-history.tsx` (list, search, view, re-run, delete, clear).
- `AuditWorkspace` refactored: displayed report now lives in `audit/store.ts` (single source); successful audits publish + save to history; external `requestAudit()` re-runs drive the form.
- Verified: typecheck/lint/format clean; page 200, no runtime errors. (localStorage behavior is client-side — manual browser check recommended.)

## Architecture Generator (Step 8) — done

- **DRY refactor:** extracted shared Gemini client `src/lib/gemini.ts` (`generateStructured<T>(prompt, schema)` + `isGeminiConfigured()` + `GeminiError`). AI analysis + architecture both use it; each keeps its own stub fallback.
- `src/features/architecture/` feature: `types.ts`, `schema.ts`, `prompt.ts` (targets this project's conventions), `data.ts` (stub plan with slugified feature), `api/architect.ts`, `hooks/use-architecture.ts`, `components/architecture-generator.tsx`.
- `app/api/architecture/route.ts` — `POST { description }` → plan. New route page `app/architecture/page.tsx`.
- Nav: `src/components/dashboard/sidebar-nav.tsx` (client, `usePathname` active state, cross-page-safe links incl. Architecture). AppShell now takes `title`/`eyebrow`; header CTA → New plan.
- Verified: typecheck/lint/format clean; architecture endpoint returns stub plan, too-short → 400, `/architecture` 200; analyze regression-tested OK after refactor.

## Live (keys configured)

- `GOOGLE_PAGESPEED_API_KEY` + `GEMINI_API_KEY` in `.env.local` (gitignored). Audit, AI analysis, architecture, and system design all verified `source: "live"`.
- Gemini key was rotated after a transcript exposure; PageSpeed key recreated (first new key's project had the API blocked — fixed with a fresh enabled key).
- Bugfix: PageSpeed `details.items` is polymorphic (array | object) — schema accepts `unknown`, adapter guards with `Array.isArray`.

## System Design (Step 9) — done

- `src/features/system-design/` feature: types/schema/prompt/data/api + `hooks/use-system-design.ts`.
- `components/mermaid-diagram.tsx` — Mermaid **lazy-loaded** (dynamic import, kept out of initial bundle), `securityLevel: "strict"`, falls back to raw code on parse failure.
- `components/system-design-generator.tsx` — architecture, diagram, routing, caching, prefetching, pagination, error boundaries, lazy loading, folders, data flow, tradeoffs.
- `app/api/system-design/route.ts` + `app/system-design/page.tsx`; nav item added.
- Verified: typecheck/lint/format clean; live design returns valid Mermaid flowchart; `/system-design` 200.

## React Review (Step 10) — done

- `src/features/review/` feature: types/schema/prompt/data/api + `hooks/use-review.ts`, `components/code-review.tsx` (paste box + sample loader, score gauge, findings, improved code, explanation).
- `app/api/review/route.ts` + `app/review/page.tsx`; nav item added.
- Verified live: buggy sample → score 65, 5 findings, rewritten component; too-short → 400; `/review` 200.

## Pushed

- GitHub: https://github.com/hraj6056/perfect-lens (private). First checkpoint commit covers Steps 1-9 + fixes.

## Bundle Analyzer (Step 11) — done

- `src/features/bundle/` feature: `types.ts`, `schema.ts` (loose Zod for webpack stats), `analyzer.ts` (pure `analyzeStats` — totals, vendor/app split, async chunks, largest assets/modules, duplicate-package detection via distinct node_modules locations, rule-based suggestions), `components/bundle-analyzer.tsx`.
- Local-only: parses the uploaded `stats.json` in-browser (FileReader), nothing uploaded. No route/key needed. `app/bundle/page.tsx`; nav item added.
- Verified: typecheck/lint/format clean; `/bundle` 200; analyzer logic sanity-checked against a fixture (totals, async count, duplicate detection).

## Caching fix

- AI analysis converted from `useMutation` to a cached `useQuery` (queryKey url+fetchedAt, staleTime/gcTime Infinity) — no re-analysis on remount / client-side navigation.
- Dashboard audit auto-run now skips when a report already exists in the store (no re-audit on return).

## Next

UI redesign pass (requested — current look is too plain), then Step 12 Deployment (error/loading routes, metadata, Vercel).

## Self-audit (local Lighthouse, production build)

- Desktop: Performance 100, Accessibility 100, Best Practices 100, SEO 100.
- Mobile: Performance 93 (LCP ~3.1s under 4× CPU throttle), A11y/BP/SEO 100 — all green.
- Wins: trimmed Bricolage to 2 weights, `display: swap`, `preload: false` on mono, dropped `background-attachment: fixed`. Desktop SI 2.0s→0.4s, LCP 1.0s→0.6s.
- Auditing our own app via the PageSpeed tool needs a public URL → at deploy (Step 12).
- Deployment hardening (Step 12) — pending (error boundaries, loading/error routes, Vercel).

## Next

Pick: Step 9 **System Design** (+ Mermaid/React Flow diagrams), Step 10 **React Review** (paste component → score + improved version), or Step 12 **Deployment polish**. See [`roadmap.md`](./roadmap.md).
