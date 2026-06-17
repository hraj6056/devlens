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
