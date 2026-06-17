---
name: software-engineering
description: General software engineering practices for this repo — feature-first architecture, separation of concerns, naming, error handling, commits, testing, and avoiding premature complexity. Use when designing modules, structuring files, or reviewing non-React code.
---

# Software Engineering Practices

Stack-agnostic practices for PerfLens AI. Pair with `react-best-practices` for component-level rules.

## Core principles

- **DRY** (Don't Repeat Yourself): one canonical source for each piece of knowledge. Duplicated logic → extract to `lib`/shared. BUT: don't over-DRY — two things that look alike today but change for different reasons should stay separate (false abstraction is worse than duplication). Rule of three: extract on the third real repeat.
- **KISS**: simplest thing that works. Clever < clear.
- **YAGNI**: build for today's requirement, not an imagined future. Don't pre-build later roadmap steps.
- **SOLID** (where OOP applies):
  - **S** Single Responsibility — one module, one reason to change.
  - **O** Open/Closed — extend via new modules (new adapter, new feature), don't edit stable core to add a variant.
  - **L** Liskov — implementations honor their interface's contract.
  - **I** Interface Segregation — small focused types/props, not god-objects.
  - **D** Dependency Inversion — depend on abstractions (an `Analyzer`/`AiProvider` interface), not concrete vendors. This is what lets PageSpeed/Gemini swap.
- **Composition over inheritance** — compose small functions/components; avoid deep class hierarchies.
- **Immutability** — don't mutate props, state, or shared objects. Return new values; spread/clone. Predictable data flow.
- **Least surprise** — code does what its name and signature imply, no hidden side effects.

## Architecture — feature-first

- Group by **feature**, not by file type: `src/features/<name>/` owns its `types.ts`, `data.ts`, `api/`, `hooks/`, `store/`, `utils/`. Cross-feature shared code goes in `src/components`, `src/lib`, `src/types`.
- A feature should be deletable in one folder. If deleting it means hunting through ten directories, the boundary leaked.
- Dependencies point inward: features depend on `lib`/shared, not on each other. If two features need the same thing, promote it to shared — don't import feature A from feature B.

## Separation of concerns

- Keep these layers distinct: **UI** (components) / **service** (API clients, AI orchestration in `src/services` or `features/<f>/api`) / **adapter** (normalize raw API JSON → UI model) / **data** (types, persistence).
- Components render; they don't fetch raw APIs or hold business logic. Services talk to the outside world. Adapters translate. Treat AI as a service layer, not prompts sprinkled in JSX.
- One module = one responsibility. A file doing fetch + transform + render is three files.

## Naming & readability

- Names say intent: `normalizePageSpeedReport`, not `processData`. `isAuditRunning`, not `flag`.
- Match the surrounding code's idiom, comment density, and casing. Read neighbors before adding.
- Comments explain **why**, not what. Delete commented-out code — git remembers.

## Error handling

- Fail loud and early at boundaries (env, API input). Use Zod to validate; throw clear messages (see `src/lib/env.ts`).
- Never swallow errors silently. Either handle, or rethrow with context.
- Distinguish expected failures (bad URL, rate limit → user-facing message) from bugs (throw, log).
- Every external call (PageSpeed, Gemini) needs a timeout + error path + user-visible state.

## Simplicity

- Build for today's requirement, not an imagined future. YAGNI. The roadmap is the plan — don't pre-build Step 9 while doing Step 3.
- Prefer the boring, obvious solution. Add abstraction when there are 2-3 real call sites, not before.
- Smallest diff that solves it. Don't refactor unrelated code in a feature PR.

## Git & changes

- Conventional Commits: `feat:`, `fix:`, `chore:`, `refactor:`, `docs:`. Subject ≤ ~50 chars, imperative.
- One logical change per commit. Body explains why when not obvious.
- Branch off `main`; don't commit secrets — `.env.local` is gitignored, `.env.example` is the template.
- Run `npm run typecheck` + `npm run lint` before committing (pre-commit runs lint-staged automatically).

## Testing & verification

- Verify behavior, not just "it compiles". Run the app / the route for real changes.
- Test the adapter/normalization layer hardest — it's where API shape drift breaks things.
- Report outcomes honestly: if a step was skipped or a test failed, say so.

## Security

- Secrets stay server-side. API keys via `src/lib/env.ts` (Zod-validated), never in client bundles or `NEXT_PUBLIC_*`.
- Validate and sanitize all external input (user URLs, API responses, AI output) before use. Never trust the network.
- Audit-target URLs are user input — validate scheme/host before fetching; don't let them hit internal hosts (SSRF).
- Don't log secrets or full request bodies. Pin dependency versions; review what you add.

## Performance & efficiency

- Don't optimize before measuring; profile, then fix the real bottleneck.
- Avoid N+1 calls and redundant fetches — batch and cache (TanStack Query handles client cache).
- Stream/paginate large payloads. Lazy-load heavy modules (charts, AI panels) below the fold.

## Documentation

- CLAUDE.md + AGENTS.md are the project's source of truth — keep them current when conventions change.
- Public functions/adapters get a one-line doc on intent + contract. Skills in `.claude/skills` capture reusable practice.

## Config & tooling

- Tooling choices are documented in CLAUDE.md. Prettier + ESLint now; Biome and micro-frontend are planned **later** experiments — don't entangle code with the current linter in ways that block a swap.
- Keep `next.config.ts`, env schema, and design tokens as the single sources of truth.
