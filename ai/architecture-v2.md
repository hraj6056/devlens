# DevLens v2.0 — Architecture

_"Inside-Out Micro Intelligence Engine." Companion to the v2.0 roadmap in
[`backlog.md`](./backlog.md). Grounded in the v1.5.x codebase — every new piece names
the existing primitive it extends._

## Invariants (non-negotiable, carried from v1)

1. **BYOK key privacy** — provider keys live in browser `localStorage` (`features/settings/store`),
   go browser→provider direct, never touch a DevLens server.
2. **$0 always-on cloud** — only on-demand serverless functions (Vercel Node, per-request).
   No databases, no cron-billed compute, no multi-tenant storage.
3. **Local/edge execution** — all monitoring data stays in the user's environment
   (browser storage or their own repo/CI).
4. **Adapter boundary** — raw engine output (CDP, oxc, Gemini) normalized into a stable UI
   model before it reaches components (CLAUDE.md rule).

## Layer model

```
v1  MACRO  (Outside-In)  build / assets / payload / point-in-time          [shipped]
            audit-runner · bundlephobia · css-analyze · observatory · crux

v2  MICRO  (Inside-In)   live React render loop, in-process telemetry      [Pillar 1]
    EDGE   (compile)     Wasm AST parse in-browser, pre-AI lints            [Pillar 3]
    SHIFT  (shift-left)  CLI + repo-as-DB, CI-native runs                   [Pillar 2]
```

Macro = "what shipped." Micro = "what the framework is doing at runtime." Edge = "what the
code says before it runs." Shift-left = "move all of it into the dev's own pipeline."

### System diagram

```mermaid
flowchart LR
  subgraph BROWSER["🖥️ Browser — BYOK, no data leaves"]
    direction TB
    DASH["Dashboard / audit<br/>trend charts"]
    REVIEW["/review"]
    WORKER["Web Worker<br/>oxc-wasm AST<br/>(Pillar 3)"]
    FSREAD["File System Access<br/>read .devlens/history<br/>(Pillar 2)"]
    STORE["adaptive-storage<br/>localStorage→OPFS→IDB"]
    KEYS["keys store<br/>(localStorage)"]
    REVIEW --> WORKER
    WORKER -->|"offline lints first"| REVIEW
    FSREAD --> STORE --> DASH
  end

  subgraph EDGE["☁️ Vercel serverless — on-demand, $0 idle"]
    direction TB
    RUNNER["/api/audit-runner<br/>thin HTTP wrapper"]
    CORE["packages/core<br/>puppeteer · CDP coverage<br/>axe · fiber probe (Pillar 1)"]
    OTHERAPI["bundlephobia · css-analyze<br/>observatory · sourcemap"]
    RUNNER --> CORE
  end

  subgraph REPO["📦 User's repo + CI — repo = versioned DB"]
    direction TB
    CLI["@devlens/cli<br/>(Pillar 2)"]
    HIST["run_&lt;ts&gt;.json<br/>.devlens/history/"]
    CRON["GitHub Actions<br/>daily cron"]
    CLI --> CORE
    CLI --> HIST
    CRON --> CLI
  end

  subgraph PROV["🌐 Providers (BYOK, browser-direct)"]
    direction TB
    GEM["Gemini"]
    PSI["PageSpeed / CrUX"]
    GH["GitHub · OSV"]
  end

  DASH -->|"key from store"| PSI
  REVIEW -->|"refactor only"| GEM
  WORKER -. "findings as context" .-> GEM
  CORE -. "fiber telemetry / coverage / a11y" .-> DASH
  HIST --> FSREAD
  KEYS -.-> DASH
  KEYS -.-> REVIEW

  classDef p1 fill:#1e3a5f,stroke:#3b82f6,color:#e0f2fe;
  classDef p2 fill:#3b2f1e,stroke:#f59e0b,color:#fef3c7;
  classDef p3 fill:#1e3b2f,stroke:#10b981,color:#d1fae5;
  class CORE,RUNNER p1;
  class CLI,HIST,CRON,FSREAD p2;
  class WORKER p3;
```

> 🔵 Pillar 1 (runtime telemetry) · 🟠 Pillar 2 (CLI + GitOps DB) · 🟢 Pillar 3 (Wasm lints).
> Keys never leave the browser; serverless is stateless; history lives in the user's repo.

---

## Pillar 1 — Inside-Out Runtime Profiling

**Goal:** component-level render telemetry (count, duration, trigger) from a real headless
load, not static analysis.

**Extends:** `app/api/audit-runner/route.ts` (already puppeteer-core + `launchBrowser` +
CDP coverage + axe). Add a probe injected *before* framework scripts run.

```
audit-runner (Node serverless)
  page.evaluateOnNewDocument( fiberProbe )      // injected pre-hydration
    └─ hooks __REACT_DEVTOOLS_GLOBAL_HOOK__.onCommitFiberRoot
         walks the committed fiber tree each commit
         records { displayName, actualDuration, commitCount, triggerReason }
  page.goto(url) → run scripted interactions → page.evaluate(collect)
  normalize → RenderTelemetry[]  (adapter)  → JSON to client
```

**Probe mechanics (the hard part):**
- Define `window.__REACT_DEVTOOLS_GLOBAL_HOOK__` shim before React loads, so React registers
  its renderer against ours. Implement `onCommitFiberRoot(id, root)` — walk `root.current`,
  read `fiber.actualDuration` / `actualStartTime` (React profiler fields), `fiber.type` for
  the component, `fiber.alternate` to diff props → infer trigger (`new-props-ref`,
  `state-update`, `context`, `parent-render`).
- Requires the app under test to run **React in profiling or dev build** for reliable
  `actualDuration` + names. Production-minified React gives anonymous fibers and no profiler
  timings. → Probe degrades gracefully: counts + tree shape always; durations + real names
  only when profiling build detected. Surface the mode in the report ("profiling data
  unavailable — minified build").

**New feature module:** `src/features/telemetry/`
- `types.ts` — `RenderTelemetry`, `ComponentStat`, `TriggerReason`.
- `use-telemetry.ts` — React Query mutation → `/api/audit-runner?probe=fiber`.
- `components/telemetry-matrix.tsx` — high-density table: component · renders · cumulative ms ·
  primary trigger. Sortable. Lives as a new `/audit` tab next to Runtime.

**Storage/archive:** new `ReportKind` `"telemetry"` in `features/history/archive.ts`; persisted
via existing `tool-cache` + `useArchiveReport` (same path as runtime/security/css).

**Risks:** fiber internals are unstable across React versions → pin probe to React 18/19 fiber
shape, feature-detect fields. Overhead of tree-walk per commit → throttle/sample, cap commits
captured. Cross-origin app under test → CDP runs same as today (no CORS issue, it's a real browser).

---

## Pillar 2 — Programmatic CLI + GitOps "database"

**Goal:** runs without the dashboard open; repo is the version-controlled history store.

**Extends:** `src/features/pipeline/workflow.ts` (already generates GitHub Actions YAML).
Factor the headless logic shared with `audit-runner` into a portable core.

### `@devlens/cli` (new npm package)
```
packages/cli/                         (pnpm/npm workspace — repo becomes a monorepo)
  src/
    core/      ← extracted from audit-runner: runner, axe scan, coverage, bundle stats
    commands/  baseline | run | report
    output/    writes .devlens/history/run_<ISO>.json
```
- `npx @devlens/cli run --url https://site.com` → headless multi-pass profile locally.
- `--baseline` writes/updates `.devlens/baseline.json`; `run` diffs against it.
- **Shared core extraction is the unlock**: `audit-runner` route and the CLI both import
  `packages/core` (puppeteer logic, normalizers, schema). The serverless route becomes a thin
  HTTP wrapper around the same functions the CLI calls. No logic duplicated.

### Repo-as-DB contract (versioned)
```jsonc
// .devlens/history/run_2026-06-21T17-50-00Z.json
{
  "schemaVersion": 1,
  "ts": "2026-06-21T17:50:00Z",
  "gitSha": "8503469",
  "url": "https://site.com",
  "lighthouse": { "performance": 92, "lcp": 2400, ... },
  "coverage": [...], "a11y": [...], "telemetry": [...]
}
```
Schema lives in `packages/schema` (shared with the app's `zod` models). Bump `schemaVersion`
on shape change; reader tolerates older versions.

### Browser ingestion (no cloud)
- Dashboard gains a **"Connect repo"** action using the **File System Access API**
  (`showDirectoryPicker`) → read `.devlens/history/*.json` from local disk.
- Parsed runs feed the existing `features/history/metrics-log` store via `adaptive-storage`
  (localStorage→OPFS→IndexedDB) — same trend charts, zero new storage tech.
- Fallback for unsupported browsers (Firefox/Safari): manual file upload `<input type=file multiple>`.

### CI generator
- `pipeline/workflow.ts` gains a **daily `schedule:` cron** template that runs the CLI in the
  user's own Actions, commits `run_*.json` back to a `devlens-history` branch. This is the
  deferred "periodic audits — option A": runs in *their* CI, their key as a repo secret,
  $0 to DevLens.

**Risks:** File System Access API is Chromium-only → upload fallback required. Monorepo
migration touches build/tooling (turbopack root, knip, tsconfig paths) — do it behind a branch.
Publishing to npm = supply-chain surface; CLI ships no keys, reads provider key from env/flag.

---

## Pillar 3 — Wasm Compiler Engine (edge layer)

**Goal:** instant offline static lints in `/review` before spending a Gemini call.

**Extends:** `src/features/ai` (Gemini service layer) + `features/review`. Wasm pre-pass gates
the AI call.

```
/review  code input
   └─ Web Worker (new: src/features/review/worker/lint.worker.ts)
        loads @oxc-parser wasm  (oxc = Rust parser → WASM, fast, runs in-browser)
        parse → AST → rule visitors:
          • inline object/array/fn props (new ref every render → child re-render)
          • missing list `key` / index-as-key
          • hook dependency smells (missing deps, object deps)
          • un-memoized expensive children
        → LintFinding[]  (instant, offline, $0)
   Gemini called ONLY for user-requested architectural refactor — receives the lint
   findings as context so it doesn't re-derive the cheap stuff. Saves tokens + latency.
```

**Worker protocol:** `postMessage({ code, filename })` → `{ findings: LintFinding[] }`. Worker
isolates the wasm + parse cost off the main thread (keeps the 100-LCP main thread clean).
CSP already allows `worker-src 'self' blob:`.

**Module layout:**
```
features/review/
  worker/lint.worker.ts      oxc-wasm load + rule engine
  lint/rules/*.ts            one file per rule (pure AST visitor, unit-testable)
  use-offline-lint.ts        spawns worker, returns findings
  components/lint-panel.tsx  shows findings before/under the editor
```

**Risks:** oxc wasm binary size (~1–2MB) → lazy-load the worker only on `/review` (route is
already prefetch-disabled). Wasm + SharedArrayBuffer needs COOP/COEP for threads — single-thread
oxc avoids that (we already set COOP `same-origin`; do **not** add COEP unless threads needed,
it breaks cross-origin BYOK fetches). Rule false-positives → start with 3–4 high-precision rules.

---

## Cross-cutting

| Concern | v2 approach |
|---|---|
| **Shared schema** | `packages/schema` — zod models shared by app, CLI, repo-DB contract. Single source of truth, versioned. |
| **Code reuse** | `packages/core` — puppeteer/CDP/axe/coverage logic shared by `audit-runner` route + CLI. Route = thin wrapper. |
| **Storage** | Reuse `adaptive-storage` everywhere (telemetry, ingested runs). No new persistence tech. |
| **Security** | Unchanged: `auditUrlSchema` SSRF guard on every runner input; static CSP (v1.5.3); keys never server-side; CLI reads key from env, never bundles it. |
| **Versioning** | `STORAGE_VERSION` bump if persisted shapes change (triggers the existing release purge). |
| **Perf** | Wasm + fiber-probe work stays off the main thread (worker / headless). `/review` + heavy routes already `prefetch={false}`. |

## Milestone sequencing

- **2.1 — Edge Wasm AST** (lowest risk, self-contained, no monorepo): oxc-wasm worker in
  `/review`, offline lints before Gemini, File System folder picker for repo ingest (read-only).
- **2.2 — Shift-Left** (structural): monorepo migration → `packages/core` + `packages/schema`
  + `@devlens/cli`; `pipeline` daily-cron template writing `run_*.json` to repo. Closes the
  deferred periodic-audit item.
- **2.3 — Inside-Out telemetry** (hardest, depends on `packages/core`): fiber probe in the
  shared runner, telemetry matrix tab.

Rationale: 2.1 ships value with zero architectural churn. 2.2 builds the monorepo + schema
foundation that 2.3's shared runner needs. 2.3 last because fiber internals carry the most risk.

## Resolved decisions (v2 kickoff)

1. **Monorepo tooling → pnpm workspaces + Turborepo.** Turborepo integrates with Vercel
   zero-config (task graph + remote cache). pnpm's isolated store cleanly decouples the
   node-native runner deps (`@sparticuz/chromium`, `puppeteer-core`) from the Next client
   bundle — npm's hoisting frequently mis-resolves these. `packages/core` + `packages/schema`
   share via the pnpm store.
2. **Fiber probe → adaptive degradation, staging-first pitch.** Production/minified React
   yields anonymous fibers + empty durations. Don't fail — capture structural render *counts*
   always, and surface a UI banner:
   > ⚠️ Minified production build — structural render counts only. For names + timings, run
   > against a staging / profiling deploy (`next build --profile`).
   This intentionally positions telemetry as an internal-pipeline (Shift-Left) tool, not a
   public-site scanner.
3. **Parser → oxc, committed.** `@oxc-parser/wasm` ships a clean decoupled AST at ~1MB vs
   SWC's ~5MB+ wasm; single-thread, Web-Worker-friendly, no COEP needed.
4. **CLI distribution → public npm under `@canary`/`@beta` tag.** `npx @devlens/cli@canary`
   stays fast in CI; `npx github:...` would re-pull the whole monorepo + bootstrap root
   devDeps every cron run. Iterate on pre-release tags, promote to `latest` when stable.

---

## Milestone 2.1 — contracts

### Worker boundary (Pillar 3)
```
[CodeMirror input] ──postMessage(LintRequest)──► [lint.worker.ts]
                                                      │ load @oxc-parser/wasm (lazy, once)
                                                      │ parse → AST → rule visitors
[lint badges / panel] ◄──onmessage(LintResponse)──────┘
```
Worker exchanges **plain JSON only** (`LintRequest`/`LintResponse`) — structured-clone safe,
no class instances. This satisfies the **adapter boundary** invariant *before* data reaches
the dashboard, and the *same* `LintFinding[]` is later handed to Gemini as refactor context.

### `LintFinding` schema — `packages/schema/lint.ts`
Single source of truth: zod schema → inferred TS types, imported by the worker, the
`/review` UI, and the Gemini context compiler. Versioned alongside the repo-DB schema.

```ts
import { z } from "zod";

/** 2.1 rule set — high-precision, low false-positive. Add rules, don't loosen these. */
export const LINT_RULE_IDS = [
  "inline-prop-ref",   // object/array/fn literal passed as prop → new ref every render
  "missing-list-key",  // .map() → JSX with no key prop
  "index-as-key",      // key={i} / key={index} — unstable across reorders
  "hook-deps",         // useEffect/useMemo/useCallback: missing or unstable-ref deps
] as const;

export const ruleIdSchema = z.enum(LINT_RULE_IDS);
export const severitySchema = z.enum(["error", "warning", "info"]);
export const categorySchema = z.enum(["render-perf", "correctness", "hooks"]);

/** 1-based line, 0-based column (CodeMirror convention). NB: oxc emits byte-offset
 *  spans (start/end), so the worker converts offset→line/col against the source. */
export const lintLocationSchema = z.object({
  line: z.number().int().positive(),
  column: z.number().int().nonnegative(),
  endLine: z.number().int().positive(),
  endColumn: z.number().int().nonnegative(),
});

export const lintFindingSchema = z.object({
  ruleId: ruleIdSchema,
  severity: severitySchema,
  category: categorySchema,
  message: z.string(),                 // human one-liner for the badge
  loc: lintLocationSchema,
  snippet: z.string().max(280),        // offending slice — UI hover + Gemini context (token-capped)
  suggestion: z.string().optional(),   // textual hint, NOT an autofix (2.1 is read-only)
  docsUrl: z.string().url().optional(),
});
export type LintFinding = z.infer<typeof lintFindingSchema>;

/** Worker protocol — JSON, structured-clone safe. */
export const lintRequestSchema = z.object({
  filename: z.string(),                // drives parser mode (.tsx/.jsx/.ts) + display
  code: z.string(),
  ruleIds: z.array(ruleIdSchema).optional(), // subset to run; default = all
});
export type LintRequest = z.infer<typeof lintRequestSchema>;

export const lintResponseSchema = z.object({
  filename: z.string(),
  findings: z.array(lintFindingSchema),
  parseMs: z.number(),                 // surfaced as "linted in Xms"
  truncated: z.boolean(),              // finding cap hit (log it, never silently drop)
  error: z.string().nullable(),        // parse failure → [] findings + message, never throw to UI
});
export type LintResponse = z.infer<typeof lintResponseSchema>;
```

### Gemini handoff
`features/ai` compiles findings into prompt context so the model skips the cheap derivations:
```ts
// compact form — drop docsUrl, dedupe by ruleId+loc, keep snippet short to save tokens
function toGeminiContext(f: LintFinding[]): string {
  return f.map((x) => `- [${x.ruleId} @ ${x.loc.line}:${x.loc.column}] ${x.message}`).join("\n");
}
```
Findings are deterministic + free (offline). Gemini is invoked **only** for user-requested
architectural refactors, and receives this list so it focuses on judgment, not lint-grade nits.
