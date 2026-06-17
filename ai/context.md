# Context

_Last updated: 2026-06-17_

## Stack

- **Framework:** Next.js 16.2.9 (App Router) — breaking changes vs older Next; read `node_modules/next/dist/docs/` before Next-specific code (see `AGENTS.md`).
- **Language:** TypeScript (strict).
- **UI:** React 19, Tailwind CSS v4 (`@theme inline` tokens in `app/globals.css`, no `tailwind.config`).
- **Data/server state:** TanStack Query (`src/components/providers.tsx`).
- **Client/UI state:** Zustand (`src/store/`).
- **Validation:** Zod (env + API boundaries).
- **Charts:** Recharts.
- **Tooling:** ESLint (next core-web-vitals + ts), Prettier (+tailwind plugin), Husky + lint-staged.
- **Hosting target:** Vercel.

Path alias: `@/*` → repo root (import as `@/src/...`).

## API keys

| Key | Env var | Status |
| --- | --- | --- |
| Google PageSpeed | `GOOGLE_PAGESPEED_API_KEY` | ❌ not provided — stub adapter for now |
| Google Gemini | `GEMINI_API_KEY` | ❌ not provided — stub for now |

Template: `.env.example`. Real values go in `.env.local` (gitignored). Validated in `src/lib/env.ts` (optional now; `requireEnv()` to enforce per-feature).

## Constraints & conventions

- Server Components by default; `"use client"` only at interactive leaves.
- Secrets server-side only — never `NEXT_PUBLIC_*` for keys.
- Audit-target URLs are user input — validate scheme/host (SSRF) before fetching.
- Normalize external API JSON through an adapter before it reaches components.

## Planned experiments (later)

- **Biome** — candidate replacement for Prettier + ESLint.
- **Micro-frontend** — possible architecture split.

Keep code loosely coupled to the current linter and keep features separable so both stay cheap. See [`decisions.md`](./decisions.md).
