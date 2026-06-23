import Link from "next/link";
import { ExternalLink, KeyRound } from "lucide-react";
import { SectionPanel } from "@/src/components/dashboard/section-panel";

const REPO = "https://github.com/hraj6056/devlens";

type Page = {
  name: string;
  href: string;
  what: string;
  how: string;
  sections?: string[];
};

const PAGES: Page[] = [
  {
    name: "Dashboard",
    href: "/",
    what: "A read-only observatory that rolls up everything you've run — KPIs, trends, and recent activity. It doesn't run audits itself.",
    how: "Generate reports from any tool; the dashboard fills with KPIs (reports saved, audits run, latest performance + delta, Gemini tokens), engine status, Lighthouse/Core-Web-Vitals trend charts per URL, a reports-by-type breakdown, and a recent-activity feed.",
    sections: ["KPI row", "Engine status", "Lighthouse & CWV trends", "Reports by type", "Recent activity"],
  },
  {
    name: "Audit",
    href: "/audit",
    what: "Run a Google PageSpeed/Lighthouse audit of any public URL and dig into it three ways via tabs.",
    how: "Enter a URL and Run. Lighthouse tab shows scores, Core Web Vitals, opportunities, render-blocking/JS cost, and CrUX real-user field data. AI Analysis turns the report into structured fix-it cards (Gemini). Runtime runs headless Chrome for accessibility violations + exact unused JS/CSS coverage. Security grades HTTP headers via Mozilla Observatory. CSS reports stylesheet complexity. No key? Use the one-click sample audits.",
    sections: [
      "Lighthouse (scores, CWV, opportunities, render-blocking, CrUX field data)",
      "AI Analysis (Gemini fix cards)",
      "Runtime (axe-core a11y + DevTools coverage)",
      "Security (Mozilla Observatory header grade)",
      "CSS (complexity / specificity / !important)",
    ],
  },
  {
    name: "Bundle Analyzer",
    href: "/bundle",
    what: "Inspect a build, audit dependencies, and resolve source maps — in three tabs.",
    how: "Bundle: upload a webpack stats.json (parsed in-browser) for totals, vendor/app split, async chunks, duplicate packages, and the largest assets/modules. Dependencies: paste package.json to scan against OSV.dev for vulnerabilities, see lighter-alternative hints, and look up any package's size (bundlephobia). Source Map: upload a .map + a minified line:column to get the original position.",
    sections: [
      "Bundle (stats.json analysis)",
      "Dependencies (OSV vulns + alternatives + size)",
      "Source Map (minified → original)",
    ],
  },
  {
    name: "Memory Snapshot",
    href: "/memory",
    what: "Find memory leaks and heavy retainers from a Chrome heap snapshot.",
    how: "Capture a live snapshot of any URL (headless Chrome, server-side), upload a .heapsnapshot exported from DevTools → Memory, or generate a local Puppeteer capture script. Get detached DOM nodes, heaviest types/constructors, duplicate strings, leak findings — plus an optional Gemini plain-English explanation.",
    sections: [
      "Capture (live / upload / script)",
      "Overview + findings",
      "Heaviest types & constructors",
      "AI explanation",
    ],
  },
  {
    name: "Dependency Graph",
    href: "/architecture",
    what: "Map a feature's module dependencies to surface bundle weight and lazy-loading gaps (Studio).",
    how: "Describe the feature and Generate. Interactive React Flow graph plus requirements, state, API layer, hooks, types, testing, and performance notes — framed around dependency weight and code-splitting.",
  },
  {
    name: "Latency Blueprint",
    href: "/system-design",
    what: "Map data-fetching boundaries and caching to cut network latency off the main thread (Studio).",
    how: "Describe the system and Generate. Mermaid diagram, then architecture + data flow and strategy areas (routing, caching/SWR, prefetching, pagination, error boundaries, lazy loading) + tradeoffs.",
  },
  {
    name: "Execution Pre-flight",
    href: "/review",
    what: "Catch render-loop and reconciliation issues before they ship — offline first, AI second (Studio).",
    how: "Paste files. Instant offline oxc-Wasm lints (index-as-key, missing keys, inline prop refs, hook deps) run in a worker before any AI call. Then optionally Review with Gemini for a scored rewrite + inline/side-by-side diff.",
  },
  {
    name: "GitHub Pipeline",
    href: "/pipeline",
    what: "Connect a repo, see open PRs, and generate the DevLens snapshot workflow that feeds your dashboard.",
    how: "Add a GitHub token in Settings, pick a repository, then generate a ready-to-commit .github/workflows/devlens-snapshot.yml. It runs the DevLens CLI in CI (analyze, plus run for any URLs you add) and commits .devlens/history back — the dashboard reads that folder over the GitHub API. No DevLens server.",
  },
  {
    name: "Reports",
    href: "/reports",
    what: "Local history of every report you've generated, across all tools.",
    how: "Each generated report auto-saves here (kept ~100, newest first). Filter by type, search, preview the Markdown, copy/download it, or delete. Audit entries can be re-opened or re-run.",
  },
  {
    name: "Settings",
    href: "/settings",
    what: "Your bring-your-own-key configuration and local-data controls.",
    how: "Paste your Google PageSpeed key, Gemini key, and (optional) GitHub token — stored only in this browser. See AI token usage, and reset all local data (keys are kept).",
  },
];

export function AboutContent() {
  return (
    <>
      <SectionPanel title="DevLens" eyebrow="Frontend intelligence platform">
        <div className="text-muted space-y-3 text-sm leading-6">
          <p>
            DevLens is a frontend performance platform: website audits, AI analysis, dependency/latency
            design, offline code lints, bundle analysis, memory profiling, and a GitHub pipeline — built as a
            Next.js + npm-workspace monorepo with a Pulse/Studio persona toggle and a shift-left CLI.
          </p>
          <p>
            It’s <strong className="text-ink">bring-your-own-key (BYOK)</strong> and runs almost entirely in
            your browser: audits use Google PageSpeed, AI features use Gemini, dependency scans use OSV.dev,
            and the pipeline uses GitHub — all called directly from the browser with your keys, which never
            touch our servers. A few capabilities (live heap capture, the runtime scan, the bundlephobia and
            source-map endpoints) run in small serverless functions. Every report exports to agent-ready
            Markdown and is saved to local history.
          </p>
        </div>
      </SectionPanel>

      <SectionPanel title="Two workspaces" eyebrow="Pulse · Studio · one toggle">
        <div className="text-muted space-y-3 text-sm leading-6">
          <p>
            One app, one origin, two surfaces — switch with the header toggle (your choice persists). Same
            keys and history; no second login.
          </p>
          <p>
            <strong className="text-ink">Pulse</strong> — for product/QA: a clean macro view. Plain-language
            audit (rings + Core Web Vitals), a bundle Budget Scorecard, automated-run history. Engineering
            tools are hidden.
          </p>
          <p>
            <strong className="text-ink">Studio</strong> — for engineers: the full cockpit. Lighthouse + AI +
            Runtime + Security + CSS + Architecture insights, Dependency Graph, Latency Blueprint, Execution
            Pre-flight, Memory, and the GitHub Pipeline.
          </p>
        </div>
      </SectionPanel>

      <SectionPanel title="Keys you’ll need" eyebrow="Bring your own key">
        <div className="text-muted space-y-2 text-sm leading-6">
          <p className="flex items-start gap-2">
            <KeyRound className="text-primary mt-0.5 size-4 shrink-0" />
            <span>
              <strong className="text-ink">Google PageSpeed</strong> — website audits. Enable the PageSpeed
              Insights API (and, for field data, the Chrome UX Report API) on the key’s project.
            </span>
          </p>
          <p className="flex items-start gap-2">
            <KeyRound className="text-primary mt-0.5 size-4 shrink-0" />
            <span>
              <strong className="text-ink">Gemini</strong> — AI analysis, Dependency Graph, Latency Blueprint,
              Execution Pre-flight, and the memory explanation.
            </span>
          </p>
          <p className="flex items-start gap-2">
            <KeyRound className="text-primary mt-0.5 size-4 shrink-0" />
            <span>
              <strong className="text-ink">GitHub token</strong> (optional) — the Pipeline (read-only: repos +
              PRs).
            </span>
          </p>
          <p>
            Add them in{" "}
            <Link href="/settings" className="text-primary underline underline-offset-2">
              Settings
            </Link>
            . No key? The Audit page offers one-click sample audits.
          </p>
        </div>
      </SectionPanel>

      <SectionPanel title="Pages & sections" eyebrow="What each does · how to use it">
        <ul className="divide-line-soft divide-y">
          {PAGES.map((p) => (
            <li key={p.href} className="py-4 first:pt-0 last:pb-0">
              <Link href={p.href} className="text-ink hover:text-accent font-display text-base font-semibold">
                {p.name}
              </Link>
              <p className="text-muted mt-1 text-sm leading-6">{p.what}</p>
              <p className="text-muted mt-1.5 text-sm leading-6">
                <span className="text-faint font-mono text-[10px] tracking-wider uppercase">How</span> {p.how}
              </p>
              {p.sections ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {p.sections.map((s) => (
                    <span
                      key={s}
                      className="border-line bg-fill text-muted rounded-full border px-2 py-0.5 font-mono text-[10px]"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      </SectionPanel>

      <SectionPanel title="@devlens/cli" eyebrow="Shift-left · monorepo package">
        <div className="text-muted space-y-2 text-sm leading-6">
          <p>
            DevLens is a monorepo: a shared <code className="font-mono text-xs">@devlens/core</code> engine +
            zod <code className="font-mono text-xs">@devlens/schema</code> power both the web app and a
            portable CLI. Run it in CI or pre-commit hooks — keys come from env, never bundled.
          </p>
          <p>
            <code className="text-ink font-mono text-xs">devlens run &lt;url&gt;</code> — headless audit
            (coverage + a11y + heap) → <code className="font-mono text-xs">.devlens/history/run_*.json</code>.
          </p>
          <p>
            <code className="text-ink font-mono text-xs">devlens gate &lt;file…&gt;</code> — the same oxc perf
            rules as Execution Pre-flight; non-zero exit on errors.
          </p>
          <p>
            <code className="text-ink font-mono text-xs">
              devlens assert &lt;stats.json&gt; --budget &lt;KB&gt;
            </code>{" "}
            — initial-JS budget gate.
          </p>
          <p>
            <code className="text-ink font-mono text-xs">devlens analyze --dir &lt;dir&gt;</code> — project
            AST scan for thread-offload + code-splitting opportunities → Studio’s Architecture tab reads the
            output.
          </p>
        </div>
      </SectionPanel>

      <SectionPanel title="Serverless endpoints" eyebrow="Programmatic">
        <div className="text-muted space-y-2 text-sm leading-6">
          <p>
            <code className="text-ink font-mono text-xs">POST /api/sourcemap</code> — resolve a minified
            position: body <code className="font-mono text-xs">{`{ map, line, column }`}</code> → original
            source/line/column/name (+ snippet).
          </p>
          <p>
            <code className="text-ink font-mono text-xs">POST /api/audit-runner</code> — headless-Chrome a11y
            + coverage for <code className="font-mono text-xs">{`{ url }`}</code> (SSRF-guarded).
          </p>
          <p>
            <code className="text-ink font-mono text-xs">POST /api/heap-capture</code> — heap snapshot
            analysis for <code className="font-mono text-xs">{`{ url }`}</code>.
          </p>
          <p>
            <code className="text-ink font-mono text-xs">GET /api/bundlephobia?package=name@version</code> —
            cached package size.
          </p>
          <p>
            <code className="text-ink font-mono text-xs">POST /api/css-analyze</code> — CSS complexity for{" "}
            <code className="font-mono text-xs">{`{ url }`}</code> (server-fetched stylesheets).
          </p>
          <p>
            <code className="text-ink font-mono text-xs">POST /api/observatory</code> — Mozilla Observatory
            security grade for <code className="font-mono text-xs">{`{ url }`}</code>.
          </p>
        </div>
      </SectionPanel>

      <SectionPanel title="Source" eyebrow="Open on GitHub">
        <a
          href={REPO}
          target="_blank"
          rel="noreferrer"
          className="text-accent inline-flex items-center gap-1.5 text-sm font-medium hover:underline"
        >
          {REPO.replace("https://", "")}
          <ExternalLink className="size-3.5" />
        </a>
      </SectionPanel>
    </>
  );
}
