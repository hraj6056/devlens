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
    name: "Architecture",
    href: "/architecture",
    what: "Turn a feature description into a feature-first architecture plan with a dependency graph.",
    how: "Describe the feature and Generate. You get an interactive React Flow component graph (the hook), plus requirements, state management, API layer, hooks, types, testing, performance notes, and a folder structure.",
  },
  {
    name: "System Design",
    href: "/system-design",
    what: "Generate a frontend system design with an architecture diagram.",
    how: "Describe the system and Generate. Leads with a Mermaid diagram, then architecture + data flow, six strategy areas (routing, caching, prefetching, pagination, error boundaries, lazy loading), folder structure, and tradeoffs.",
  },
  {
    name: "Code Review",
    href: "/review",
    what: "Review one or more React files and get an improved rewrite with an inline/side-by-side diff.",
    how: "Add files via tabs (paste each), then Review. Gemini scores the code, lists findings tagged by file and category, and rewrites every file. On desktop, findings sit beside a sticky diff; toggle inline vs side-by-side per file.",
  },
  {
    name: "GitHub Pipeline",
    href: "/pipeline",
    what: "Connect a repo, see open PRs, and generate a Lighthouse CI GitHub Actions workflow.",
    how: "Add a GitHub token in Settings, pick a repository, view its open pull requests, then generate a ready-to-commit .github/workflows/devlens-audit.yml (with an optional lighthouserc.json) that runs Lighthouse on every PR.",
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
            DevLens is a frontend engineering platform: website audits, AI analysis, architecture and
            system-design generation, React code review, bundle analysis, memory profiling, and a GitHub
            pipeline — built feature-first on Next.js.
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
              <strong className="text-ink">Gemini</strong> — AI analysis, architecture, system design, code
              review, and the memory explanation.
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

      <SectionPanel title="For CI / CLI" eyebrow="Programmatic endpoints">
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
