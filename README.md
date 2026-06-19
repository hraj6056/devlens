# DevLens

AI-powered frontend engineering platform. Audit any site, get structured AI fixes, design architecture and systems, review React code, analyze bundles, and wire up CI — all from one workspace.

**Bring-your-own-key, mostly static.** The browser talks directly to Google (PageSpeed, Gemini) and GitHub with keys you provide — they live only in your browser. The one exception is live heap capture, which runs headless Chromium in a single Node serverless function.

## Modules

| Module | Route | What it does |
| --- | --- | --- |
| Website Audit | `/` | PageSpeed/Lighthouse audit → scores, Core Web Vitals, opportunities. One-click sample audits need no key. |
| AI Analysis | `/` | Gemini turns a report into structured fix-it insight cards (problem · root cause · code) with expand drawers. |
| Architecture | `/architecture` | Feature description → architecture plan + interactive React Flow dependency graph. |
| System Design | `/system-design` | Frontend system design doc + Mermaid diagram. |
| Code Review | `/review` | Paste a React component → score, findings, and a split-screen original→improved diff. |
| Bundle Analyzer | `/bundle` | Upload `stats.json` (parsed in-browser) → totals, chunks, duplicates, suggestions. |
| Memory Snapshot | `/memory` | Capture a live heap snapshot of any URL (server-side Chromium) or upload a `.heapsnapshot` → detached DOM nodes, heaviest retainers, duplicate strings. |
| GitHub Pipeline | `/pipeline` | Connect a repo, see open PRs, generate a Lighthouse CI GitHub Actions workflow. |

## Stack

Next.js 16 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS v4 · shadcn/ui · TanStack Query · Zustand · Zod · Recharts · React Flow · Mermaid · Geist · next-themes. Hosted on Vercel.

## Getting started

```bash
npm install
npm run dev      # http://localhost:3000
```

Add your keys in **Settings** (stored only in your browser):

- **Google PageSpeed API key** — website audits.
- **Gemini API key** — AI analysis, architecture, system design, review.
- **GitHub token** (optional, read-only) — the Pipeline.

No key? The dashboard offers **one-click sample audits** (vercel.com, react.dev, nextjs.org) with real cached data.

## Scripts

```bash
npm run dev        # dev server (Turbopack)
npm run build      # production build
npm run start      # serve production build
npm run lint       # ESLint
npm run typecheck  # tsc --noEmit
npm run format     # Prettier
```

## Architecture notes

- **Almost no backend.** Each feature calls its provider directly from the client (BYOK); keys are kept in `localStorage`, and large history/AI caches overflow from localStorage to OPFS/IndexedDB automatically. The sole server endpoint is `/api/heap-capture` (Node, headless Chromium) for live heap snapshots.
- **Feature-first** layout under `src/features/<name>/`; external API responses are normalized through adapters into stable UI models before reaching components.
- Project knowledge base (status, roadmap, decisions, context) lives in [`ai/`](./ai/).

## License

Private project.
