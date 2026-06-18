# Decision Log

ADR-lite. Newest first. Don't rewrite past entries — supersede with a new one.

---

## 2026-06-18 — Habit: Lighthouse desktop + mobile before every push

**Decision:** Always run a production-build Lighthouse pass for BOTH desktop and mobile and confirm scores before committing/pushing.
**Why:** Performance is the product's value proposition — regressions must never ship silently.
**How:** `next build && next start -p 3000`, then `npx lighthouse <url> --preset=desktop` and `--form-factor=mobile` (headless). Target: all categories green (≥90), desktop 100s.

---

## 2026-06-17 — Knowledge base in `ai/`, not agent memory

**Decision:** Store all project context/decisions/status in this versioned `ai/` folder instead of external agent memory.
**Why:** Repo-local docs are shared, reviewable, and survive across tools/contributors.

---

## 2026-06-17 — Foundation polish before features

**Decision:** Lock the stack (zod, tanstack-query, zustand, recharts, prettier, husky, env mgmt) before building real features.
**Why:** Avoid rewiring providers/config mid-feature. Stack stability first.
**Result:** Done — see [`status.md`](./status.md).

---

## 2026-06-17 — No API keys yet → stub adapters

**Decision:** No PageSpeed/Gemini keys available. Build features against stub/mock adapters; wire real keys later via `.env.local`.
**Why:** Unblock development without keys. `src/lib/env.ts` keeps keys optional + `requireEnv()` fails loud when a feature truly needs one.

---

## 2026-06-17 — Later experiments: Biome + micro-frontend

**Decision:** Plan to try **Biome** (possibly replacing Prettier+ESLint) and **micro-frontend** architecture in a later stage.
**Why:** User wants to experiment.
**How to apply now:** Don't entangle code tightly with the current linter (cheap Biome swap). Keep features cleanly separable (feature-first) so a micro-frontend split stays feasible.

---

## 2026-06-17 — Feature-first architecture + adapter pattern

**Decision:** Group by feature (`src/features/<name>/`), normalize external API responses through adapters into a stable UI model, treat AI as a service layer.
**Why:** Scalability, swappable analyzers/AI providers, testable boundaries. Core interview talking points.

---

## 2026-06-18 — DevLens rebrand: phase progress (1–5 done)

**Decision:** "PerfLens AI" → **DevLens**. Executing a 7-phase rebrand/build spec (zinc+blue theme, Geist, Vercel/Linear aesthetic) on feature branches, merge-per-phase to main. Lighthouse desktop+mobile gate before every push; no auto-deploy.
**Done:** P1 theme/shell (light+dark, next-themes), P2 nav + engine-status + BYOK gating, **P3 one-click pre-cached sample audits** (`src/features/audit/samples.ts`, no key needed), **P4 structured AI insight cards** (linked `AiInsight`: problem+fix+code, expand drawers; replaced flat topProblems/codeExamples/priorityMatrix; cache bumped to `devlens-analysis-cache-v2`), **P5 Architecture → React Flow graph** (`@xyflow/react`, `componentTree` gained `kind`+`dependsOn`, layered DAG, lazy-loaded).
**Next:** P6 Code Review split-screen (original | suggestion), P7 GitHub Pipeline (real integration; currently placeholder).
**Why:** Keep the versioned knowledge base in sync — ai/roadmap.md + status.md still use the old 12-step / PerfLens naming and are stale vs the shipped DevLens UI.

---

## 2026-06-18 — DevLens phases 6–7 done (spec complete)

**P6 Code Review split-screen:** dependency-free LCS line-diff (`src/features/review/diff.ts`) → side-by-side Original→Improved `DiffView` (line numbers, +/- signs, red/green tints, changed count, copy).
**P7 GitHub Pipeline (real, backend-free):** GitHub PAT added to BYOK keys store + Settings; `src/features/pipeline` does client-direct GitHub REST (repos + open PRs, mapped error codes) via TanStack Query; generates a ready `.github/workflows/devlens-audit.yml` (treosh/lighthouse-ci-action, mobile/desktop, repo default branch) + optional lighthouserc.json. `KeysRequired` generalized (token/key, GitHub/Google).
**Status:** all 7 DevLens rebrand/build phases shipped. App stays fully static/SSG, BYOK client-direct, no backend.
**Why:** keep versioned KB current; ai/roadmap.md + status.md still use old PerfLens 12-step naming (stale vs shipped DevLens UI) — rewrite them next if KB accuracy matters.

---

## 2026-06-19 — Micro-frontend experiment: Multi-Zones (Bundle Analyzer)

**Decision:** Explore micro-frontends via **Next.js Multi-Zones** (not Module Federation). Carve the **Bundle Analyzer** into its own Next app (`zones/bundle`, `basePath:/bundle`); the host proxies `/bundle/*` to it via `rewrites()`. POC only — runs/builds locally, not deployed.
**Why Multi-Zones:** native to Next 16 App Router + Turbopack + static SSG; Module Federation's App Router support is immature. Bundle Analyzer is the cleanest carve-out — local-only, no shared AI/keys/store, no cross-feature soft-nav needed.
**Shared code without a monorepo:** the zone sets `turbopack.root` to the repo root + aliases `@/*`→`../../*`, importing the host's feature source/UI/theme/Providers and reusing the host `node_modules`. Documents the docs' "share via monorepo/package" point without restructuring.
**Cross-zone nav:** plain `<a>` (hard nav); sidebar Bundle item flagged `external`. Removed the host `app/bundle` route so the rewrite isn't shadowed.
**Verified:** host :3000 proxies → zone :3001; both prod-build clean; Lighthouse host / 100/100/96/100, zone /bundle 100/100/100/100 (zone has no analytics → BP 100).
**Tradeoffs / next:** hard-reload across zones; as zones grow, move to a real workspace (apps/* + packages/ui) or published package. Deploy would need a 2nd Vercel project + `BUNDLE_ZONE_DOMAIN`. See [`zones/README.md`](../zones/README.md).
