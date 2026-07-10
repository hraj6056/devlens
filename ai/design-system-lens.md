# Design System Lens — Design & Evaluation

Status: design. A new DevLens lens (alongside Audit / Bundle / Architecture / Review) that
makes a repo's design system enforceable and authorable. One umbrella, two modes.

## Goal — two audiences

- **New / greenfield repos** → *ground generation*. Give Claude the repo's real components,
  tokens, icons, and runtime so generated UI uses the system instead of inventing colors.
- **Old / existing repos** → *enforce*. Scan for drift (hardcoded colors, inline styles,
  off-scale values, non-token classes), flag, suggest fixes, iterate to clean, gate CI.

Both are the *same* problem — "does this code speak the design system?" — at two lifecycle points
(author-time vs review-time). So: one lens, shared core, two modes.

## Prior art evaluated

| | `create-design-system-skill` (external) | DevLens prototype (`scripts/design-lint.mjs`) |
|---|---|---|
| Altitude | Author-time **generator** | Review/CI-time **auditor** |
| Method | Interview → gather sources → scaffold per-repo skill + knowledge base | Static scan → nearest-token suggestion |
| Scope | Components, tokens, icons, runtime bootstrap | Colors only (MVP) |
| Key idea | "A design system is a **runtime contract**, not a token dictionary" | ΔE nearest-token match, context tags |
| Gap | No enforcement / CI / drift detection | Colors-only; regex can't tell DOM from JS config; no runtime |

**Takeaways adopted:** (1) config-driven multi-source token/component extraction; (2) the
runtime-contract principle — verify tokens *resolve*, not just name-match; (3) scope beyond color.

**A third open-source scanner** (scanner + Claude skill for React/antd/Tailwind) is closest to our
Mode B. It's **heuristic (non-AST)** — our TS-AST classification is strictly better — and has **no
accessibility/contrast** dimension, our biggest differentiator. Patterns worth adopting, folded into
P0: per-rule **severities** (`error`/`warn`/`info`/`off`, gate on errors only), **`--json`** output
(feeds AI-fix), **SVG `fill`/`stroke` exemption**, and a **`ds-lint-disable-next-line`** escape hatch.
Deferred (validates our roadmap): raw-element-vs-component + spacing rules (P2/P3), fix conventions
(quoted `var()` in JSX vs bare in CSS) for the P1 codemod, and skill packaging.

**DevLens's unique edge (neither prior art has):** it drives a real browser (CDP). A **runtime
pass** reads *computed* styles off the rendered DOM and flags any color/spacing not traceable to a
token — catching inline styles, dynamic values, and third-party leakage no static scan sees.

## The umbrella — one lens, two modes

```
                    design-system.config.json  (single source of truth)
                                   │
                 ┌─────────────────┴─────────────────┐
        Shared core: token model · multi-source extractor · runtime contract
                 │                                     │
        Mode: scaffold (new)                   Mode: audit (old)
        author-time grounding                  review/CI enforcement
        → repo-local DS skill                  → static (oxc AST) + runtime (CDP)
          + knowledge base                       → flag · suggest · iterate · gate
```

Router picks the mode from repo state:
- design system present **and** violations found → **audit**
- no design system / greenfield → **scaffold** (then audit keeps it clean)

Both read one `design-system.config.json` and one normalized token/component model. Scaffold writes
the knowledge base; audit consumes it. Nothing is duplicated.

## Shared core

1. **`design-system.config.json`** — declares sources (component lib, tokens, icons, guidelines,
   Storybook) + runtime bootstrap (stylesheet imports, providers, theme attribute).
2. **Token model** — multi-source extractor: Tailwind v4 `@theme`, CSS custom props (`:root`/`.dark`),
   JSON, TS. Normalized to `{ name, mode, value, kind: color|space|font|radius|shadow }`.
3. **Runtime contract** — how tokens resolve at render (theme class, provider). Required for both the
   scaffold (so generated UI renders) and the audit runtime pass (so computed styles are comparable).

## Mode A — scaffold (new repos)

Detect/interview sources → build config → generate a repo-local design-system skill + `knowledge/`
(tokens, component signatures, icons, runtime). Output grounds Claude's UI generation. Adapt the
external reference skill rather than rebuild.

## Mode B — audit (old repos)

1. **Static pass (oxc AST)** — classify each color/spacing literal by context:
   - `className` / `style` on real DOM → **actionable** (suggest token / autofix)
   - object passed to a lib/theme/`next/og` → **informational** (can't use a class here)
   This fixes the prototype's main false-positive source.
2. **Runtime pass (CDP)** — computed styles off the rendered DOM → flag colors not in the palette.
3. **Report** — grouped: replace (exact token) · near · orphan (candidate new token), each with
   `file:line`, context, and suggestion.
4. **Iterate** — run → flag → (AI/human) fix → re-run → loop until clean.
5. **Gate + AI-fix** — reuse the existing source-mapped gate + AI remediation PR flow.

## Accessibility dimension

a11y is a dimension of this lens, not a separate pipeline. Two layers:

- **Runtime (exists in DevLens today)** — axe-core over CDP: per-element WCAG 2.1/2.2 A+AA
  (contrast, names/labels, ARIA, structure, keyboard, media). Reactive; only sees crawled states.
- **Systemic (added by this lens)** — shift-left, source-level:
  1. **Token-pair contrast matrix** — WCAG ratio for every meaningful fg×bg pair
     (`ink/muted/faint/accent` × `bg/surface/surface-2`) per theme. Thresholds: AA normal ≥4.5,
     large ≥3.0, non-text/UI ≥3.0 (1.4.11), AAA ≥7. Catches unsafe palettes before any element uses
     them. (P0.)
  2. **Static in-context contrast** — hardcoded color vs nearest resolvable bg (AST).
  3. **Runtime computed-contrast (CDP)** — composites alpha overlays / gradients / images that the
     token matrix can't see (e.g. text on a semi-transparent tint). (P1.)
  4. **Interaction/motion tokens** — focus-visible ring ≥3:1 + offset; target size ≥24px (2.5.8);
     `prefers-reduced-motion` handling. (P1–P2.)
  5. **Color-alone signals** (1.4.1) — status conveyed only by color. (P2.)

Split: **axe = per-element, reactive** · **this lens = per-token, systemic**. Every a11y fix in this
project's history (`--faint` 3.9:1, button 3.67:1, callout-on-tint 4.43:1) was a systemic miss the
token matrix / runtime-composite would have caught pre-commit.

## Iteration loop

```
audit → violations? → suggest/autofix → re-audit → converge (0 actionable) → gate green
```

## Phasing

- **P0** — shared token extractor + config schema + Mode-B static pass with AST context
  classification + **token-pair contrast matrix** + iteration report. (Prototype proves ΔE matching.)
- **P1** — Mode-B runtime pass (CDP computed styles) + autofix codemod for exact DOM matches.
- **P2** — Mode-A scaffold (adapt reference skill) + router.
- **P3** — beyond color: spacing / typography / radius scales; component-usage checks.

## Fit in DevLens

New lens in the module set. Reuses: oxc AST (static), CDP (runtime), source-mapped model + gate,
AI remediation. Dogfoods on this monorepo and the portfolio (`--color-*` tokens are the fixture).

## Open questions

- Autofix confidence threshold before opening a PR vs. suggest-only.
- Config discovery: infer from Tailwind/CSS automatically vs. always require the config file.
- Component-level checks (right component for the job) — likely needs the Storybook/types source
  from Mode A, so Mode B gets richer once a repo has been through scaffold.
