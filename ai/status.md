# Build Status

_Last updated: 2026-06-19_

## Summary

**DevLens** (formerly "PerfLens AI") — an AI-powered frontend engineering platform. One shared AI engine across modules: Website Audit, AI Analysis, Architecture, System Design, Code Review, Bundle Analyzer, GitHub Pipeline.

All 12 original build steps **and** the 7-phase DevLens rebrand/build are shipped, plus added analyzers. Architecture: **static pages + BYOK client-direct** for almost everything (browser → Google/GitHub with keys in `localStorage`), with **one Node backend function** (`/api/heap-capture`) added for live heap-snapshot capture. Deployed on Vercel.

## Architecture (current) 

- **Mostly backend-free.** `src/lib/env.ts` and the original `app/api/*` audit/AI routes were removed; the only server code is `app/api/heap-capture` (Node, headless Chromium — see [`decisions.md`](./decisions.md)). Every other feature calls the provider directly from the client:
  - Audits → `https://www.googleapis.com/pagespeedonline/...` (user PageSpeed key).
  - AI (analysis / architecture / system-design / review) → Gemini REST via `src/lib/gemini-browser.ts` `generateStructured()` (user Gemini key; `gemini-2.5-flash`, `thinkingBudget:0`, JSON mode, 429 retry/backoff, token usage tracked).
  - Pipeline → `api.github.com` (user PAT).
- **BYOK keys** live only in the browser (`src/features/settings/store.ts`, persisted `perflens-keys`): `pagespeedKey`, `geminiKey`, `githubToken`. Features show a `KeysRequired` empty state until their key is present.
- **Adaptive persistence** (`src/lib/adaptive-storage.ts`): localStorage for small data, overflowing to OPFS / IndexedDB (`opfs.ts`, `idb.ts`) for large history + analysis caches.
- **Theme:** light + dark (zinc + blue, Vercel/Linear aesthetic), `next-themes` (class strategy, system default), Geist fonts, shadcn/ui primitives (`@base-ui/react`), `tw-animate-css`. Tokens in `app/globals.css` `@theme inline`.
- **Analytics:** `@vercel/analytics` (`<Analytics />` unconditional per Vercel quickstart; local-prod best-practices 96 is the analytics 404 — 100 on the deployed site).

## Routes (all client pages, SSG)

`/` dashboard (audit + AI analysis) · `/architecture` · `/system-design` · `/review` · `/bundle` · `/pipeline` · `/reports` · `/settings`.

## Features — done

- **Website Audit** — `auditUrlSchema` (http/https + SSRF guard), PageSpeed fetch + adapter → stable `AuditReport` UI model. Report shown is **derived** from current url+strategy and saved history; URL validated before run.
- **One-click onboarding** — `src/features/audit/samples.ts` ships real cached PageSpeed reports (vercel.com, react.dev, nextjs.org); the idle dashboard offers one-click sample audits with **no key needed**.
- **AI Analysis** — structured **insight cards** (`AiInsight`: problem + severity + fix action + impact/effort/metric-gain + optional inline code) with expand drawers (what's wrong · root cause · code). Explicit generate, cached per report+source (`devlens-analysis-cache-v2`), no auto-run.
- **Architecture** — feature prompt → plan; `componentTree` is a graph (`kind` + `dependsOn`) rendered as an interactive **React Flow** (`@xyflow/react`) layered DAG, lazy-loaded.
- **System Design** — design doc + Mermaid flowchart (lazy-loaded, strict, graceful fallback).
- **Code Review** — paste component → score + findings + **split-screen diff** (`src/features/review/diff.ts` LCS line-diff → `DiffView`: original→improved, line numbers, +/- tints, copy).
- **Bundle Analyzer** — upload `stats.json`, parsed **in-browser** (no upload): totals, vendor/app split, async chunks, largest assets/modules, duplicate packages, suggestions.
- **GitHub Pipeline** — connect a repo (PAT, BYOK), list open PRs, generate a ready `.github/workflows/devlens-audit.yml` (Lighthouse CI via `treosh/lighthouse-ci-action`, mobile/desktop) + optional `lighthouserc.json`.
- **Usage tracking** — `src/lib/usage-store.ts` (tokens/calls/budget) shown in Settings.

## Quality gate (every push)

Production-build Lighthouse, desktop + mobile, before pushing. Current: desktop **100/100/96/100** across pages; mobile perf **89–93**, a11y/seo **100**, best-practices **96** (= analytics 404 locally → **100** deployed).

## Not built / deferred

- Real per-PR audit execution inside DevLens (the Pipeline generates CI config; it doesn't run audits itself — by design, no backend).
- Experiments: Biome (lint/format swap), micro-frontend split. See [`decisions.md`](./decisions.md).
