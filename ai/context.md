# Context

_Last updated: 2026-06-19_

## Product

**DevLens** — AI-powered frontend engineering platform. Modules: Website Audit, AI Analysis, Architecture, System Design, Code Review, Bundle Analyzer, GitHub Pipeline. Repo: `github.com/hraj6056/devlens`. Hosted on Vercel.

## Stack

- **Framework:** Next.js 16.2.9 (App Router) — breaking changes vs older Next; read `node_modules/next/dist/docs/` before Next-specific code (see `AGENTS.md`).
- **Language:** TypeScript (strict).
- **UI:** React 19, Tailwind CSS v4 (`@theme inline` tokens in `app/globals.css`, no `tailwind.config`), shadcn/ui (`@base-ui/react`), `lucide-react`, `tw-animate-css`.
- **Theme:** light + dark via `next-themes` (class strategy, system default), Geist fonts (`geist`).
- **Server/data state:** TanStack Query (`src/components/providers.tsx`).
- **Client/UI state:** Zustand (with `persist` + adaptive storage).
- **Validation:** Zod (API-response + model-output boundaries).
- **Charts/graph:** Recharts, `@xyflow/react` (React Flow), Mermaid (lazy-loaded).
- **Analytics:** `@vercel/analytics`.
- **Tooling:** ESLint (next core-web-vitals + ts), Prettier (+tailwind plugin), Husky + lint-staged.

Path alias: `@/*` → repo root (import as `@/src/...`).

## Architecture model — BYOK client-direct + one backend function

The app is **static pages + BYOK client-direct** for almost everything: no `src/lib/env.ts`, and the only server code is **one Node Route Handler**, `app/api/heap-capture` (headless Chromium for live heap snapshots — see [`decisions.md`](./decisions.md)). Every other external call goes browser → provider directly, using **user-supplied keys** (BYOK) stored only in `localStorage`:

| Provider | Used by | Credential (BYOK) | Client entry |
| --- | --- | --- | --- |
| Google PageSpeed | Website Audit | `pagespeedKey` | direct `fetch` |
| Google Gemini | AI analysis / architecture / system design / review | `geminiKey` | `src/lib/gemini-browser.ts` |
| GitHub | Pipeline (repos, PRs) | `githubToken` (PAT) | `src/features/pipeline/api.ts` |

Keys: `src/features/settings/store.ts` (persisted `perflens-keys`). Features render `KeysRequired` until their key exists.

**Adaptive persistence** (`src/lib/adaptive-storage.ts`): localStorage → OPFS → IndexedDB as data grows (history, analysis caches). Heavy bundle `stats.json` parsing runs in a web worker.

## Constraints & conventions

- Server Components by default; `"use client"` only at interactive leaves.
- BYOK keys are client-side by design — they go browser → provider, **never** to our servers (we have none). Never commit a key; `.env.local` is gitignored and used only for local sample-data generation scripts.
- Audit-target URLs are user input — validate scheme/host (SSRF guard) before fetching.
- Normalize external API JSON through an adapter into a stable UI model before it reaches components.
- AI is a service layer (`gemini-browser.ts` `generateStructured`), not inline prompts in components.

## Planned experiments (later)

- **Biome** — candidate replacement for Prettier + ESLint.
- **Micro-frontend** — possible architecture split.

Keep code loosely coupled to the current linter and features separable so both stay cheap. See [`decisions.md`](./decisions.md).
