---
name: react-best-practices
description: React 19 + Next.js 16 App Router best practices for this codebase — Server vs Client Components, rendering performance, hooks, data fetching, accessibility. Use when writing or reviewing any React/Next component or hook.
---

# React Best Practices (React 19 + Next 16 App Router)

Apply these when authoring or reviewing components, hooks, or pages in this repo. They reflect this stack: Server Components by default, TanStack Query for client data, Zustand for UI state, Tailwind v4.

## Server vs Client Components

- Server Component is the **default**. Add `"use client"` ONLY when the file needs state, effects, event handlers, browser APIs, or a client-only library.
- Keep `"use client"` at the **leaves**. Don't mark a whole page client just to add one interactive button — extract the button.
- Fetch data and read secrets/env in Server Components / Route Handlers. Never ship API keys to the client.
- Pass server data down as serializable props. Functions and class instances don't cross the boundary.

## Rendering performance

- Avoid creating new object/array/function references inline as props to memoized children — that defeats memoization. Hoist or `useMemo`/`useCallback` only when a real re-render problem exists, not preemptively.
- Don't reach for `memo`/`useMemo`/`useCallback` by reflex. Measure first; most components don't need them. React 19's compiler-friendly patterns reduce the need.
- Lists need stable, unique `key` — never the array index when items can reorder/insert/delete.
- Co-locate state with the component that uses it. Lift only as far as the nearest common ancestor that needs it. Lifting too high causes wide re-renders.
- Split large client trees so state changes re-render the smallest subtree.

## Hooks

- Effects are for **synchronizing with external systems** (subscriptions, DOM, non-React widgets), not for deriving state. Derive during render instead.
- Every value used inside `useEffect`/`useCallback`/`useMemo` belongs in the dependency array. Don't silence the lint rule — fix the dependency.
- No conditional hooks. Hooks run in the same order every render.
- Custom hooks (`useX`) for reusable stateful logic; keep them pure of JSX.
- Cleanup in effects (return a teardown) for subscriptions/timers/listeners.

## Data fetching & state

- Server data → fetch in Server Components, or via TanStack Query in Client Components (`useQuery`/`useMutation`). Don't hand-roll `useEffect` + `fetch` + `useState`.
- UI/app state (theme, sidebar, modals) → Zustand store in `src/store/`. Keep server cache OUT of Zustand — that's Query's job.
- Validate external/API data with Zod at the boundary; normalize into a stable UI model before it reaches components (adapter pattern — see CLAUDE.md).
- Show loading + error states for every async surface. Use `loading.tsx`/`error.tsx` or Query's `isPending`/`isError`.

## Accessibility & semantics

- Use semantic elements (`button`, `nav`, `main`, `article`, headings in order). `div` with `onClick` is not a button.
- Interactive elements need an accessible name (text, `aria-label`). Icon-only buttons must label.
- Maintain visible focus states; don't remove outlines without a replacement.
- Form inputs need associated `<label htmlFor>`.

## TypeScript & structure

- `strict` is on. No `any` — prefer `unknown` + narrowing, or a precise type.
- Props/types live with the feature in `features/<name>/types.ts`. Shared primitives in `src/types`.
- Name event handlers `handleX`; name booleans `isX`/`hasX`.

## Review checklist

- [ ] Is this Client Component actually interactive? If not, drop `"use client"`.
- [ ] Any new inline refs passed to memoized children?
- [ ] Effect dependency arrays complete and honest?
- [ ] Loading + error states present for async?
- [ ] External data validated + normalized before render?
- [ ] Semantic + labeled + keyboard-reachable?
