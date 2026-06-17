# ai/ — Project Knowledge Base

Single source of truth for PerfLens AI project context, decisions, and progress.
Lives in the repo (versioned) instead of external/agent memory, so any contributor or agent can read it.

## Files

| File | Purpose |
| --- | --- |
| [`status.md`](./status.md) | Current build state — what's real vs mock, what's done |
| [`roadmap.md`](./roadmap.md) | The 12-step plan and per-step progress |
| [`decisions.md`](./decisions.md) | Decision log (ADR-lite) — what we chose and why |
| [`context.md`](./context.md) | Stack, API-key status, constraints, planned experiments |

## Conventions

- Keep dates absolute (`YYYY-MM-DD`).
- One concern per file; cross-link with relative paths.
- Update the relevant file when a fact changes — stale docs are worse than none.
- New decisions append to `decisions.md` (don't rewrite history; supersede).
