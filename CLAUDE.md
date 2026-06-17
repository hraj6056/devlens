@AGENTS.md

# PerfLens AI

AI-powered frontend engineering platform. Modules share one AI engine: Website Audit, AI Architecture, React Review, Bundle Analyzer. Audit is the MVP; others are roadmap.

## Stack

- Next.js 16.2.9 (App Router) + React 19 + TypeScript (strict).
- Tailwind CSS v4 (`@import "tailwindcss"` in `app/globals.css`, `@tailwindcss/postcss`). No `tailwind.config` — theme tokens live in `@theme inline` block in `globals.css`.
- Turbopack (`turbopack.root` pinned in `next.config.ts`).
- Path alias: `@/*` → repo root. Import as `@/src/...`.

Planned (not yet installed): zod, @tanstack/react-query, zustand, recharts, react-hook-form, framer-motion, shadcn/ui.

## Layout — feature-first

```
app/                  Next App Router (layout, page, globals.css)
src/
  components/         shared UI (dashboard/ shell + primitives)
  features/<name>/    feature module: data.ts, types.ts (later: api/, hooks/, store/)
```

Group by feature, not by file type. Each feature owns its types + data + logic.

## Conventions

- Server Components by default. Add `"use client"` only when needed.
- Types in `features/<name>/types.ts`. Mock/seed data in `data.ts` until real APIs wired.
- Normalize external API responses (PageSpeed, Gemini) through an adapter into a stable UI model before they touch components — components never see raw API JSON.
- AI is a service layer, not inline prompts in components.
- Tailwind utility classes inline; no CSS modules. Slate/teal/emerald/amber palette already in use.

## Commands

- `npm run dev` — dev server (Turbopack)
- `npm run build` — production build
- `npm run lint` — ESLint (next core-web-vitals + ts)

## Knowledge base — `ai/`

Project status, roadmap progress, decisions, and context live in [`ai/`](./ai/) (versioned, not agent memory). Read it before non-trivial work; update the right file when a fact changes.

- `ai/status.md` — what's real vs mock
- `ai/roadmap.md` — 12-step plan + progress
- `ai/decisions.md` — decision log (why we chose things)
- `ai/context.md` — stack, key status, constraints, experiments

## State now

Dashboard shell + audit page exist with **mock data only** (`src/features/audit/data.ts`). No live PageSpeed, no AI, no persistence yet. Next: foundation polish (deps + config), then real Audit Engine.

## IMPORTANT

Next.js 16 has breaking changes vs older versions. Read `node_modules/next/dist/docs/` before writing any Next-specific code (routing, server actions, metadata, config). See AGENTS.md.
