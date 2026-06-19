import type { AuditReport } from "./types";

/** Pre-cached real PageSpeed audits (mobile) for one-click onboarding — no key needed. */
export const SAMPLE_REPORTS: AuditReport[] = [
  {
    url: "https://vercel.com",
    strategy: "mobile",
    fetchedAt: "2026-06-19T07:35:31.866Z",
    source: "live",
    scores: [
      {
        key: "performance",
        label: "Performance",
        value: 66,
        delta: "From latest run",
      },
      {
        key: "accessibility",
        label: "Accessibility",
        value: 95,
        delta: "From latest run",
      },
      {
        key: "bestPractices",
        label: "Best Practices",
        value: 92,
        delta: "From latest run",
      },
      {
        key: "seo",
        label: "SEO",
        value: 100,
        delta: "From latest run",
      },
    ],
    vitals: [
      {
        label: "LCP",
        value: "8.3 s",
        status: "Poor",
      },
      {
        label: "CLS",
        value: "0",
        status: "Good",
      },
      {
        label: "TTFB",
        value: "Root document took 10 ms",
        status: "Good",
      },
      {
        label: "FCP",
        value: "2.6 s",
        status: "Needs work",
      },
    ],
    opportunities: [
      {
        title: "Reduce unused JavaScript",
        priority: "Medium",
        savings: "0.75s",
        affectedResources: 14,
        fix: "Reduce unused JavaScript and defer loading scripts until they are required to decrease bytes consumed by network activity. [Learn how to reduce unused JavaScript](https://developer.chrome.com/docs/lighthouse/performance/unused-javascript/).",
        resources: [
          {
            url: "https://vercel.com/vc-ap-vercel-marketing/_next/static/immutable/chunks/35oh2atsyy0iq.js",
            detail: "67 KB",
          },
          {
            url: "https://vercel.com/vc-ap-vercel-marketing/_next/static/immutable/chunks/0vhkqz3i5gt1m.js",
            detail: "54 KB",
          },
          {
            url: "https://vercel.com/vc-ap-vercel-marketing/_next/static/immutable/chunks/33cg2egwqongj.js",
            detail: "43 KB",
          },
          {
            url: "https://vercel.com/vc-ap-vercel-marketing/_next/static/immutable/chunks/0kajboeihkb21.js",
            detail: "39 KB",
          },
          {
            url: "https://vercel.com/vc-ap-vercel-marketing/_next/static/immutable/chunks/19y48ng0oq3kw.js",
            detail: "36 KB",
          },
        ],
      },
      {
        title: "Reduce unused CSS",
        priority: "Low",
        savings: "0.15s",
        affectedResources: 2,
        fix: "Reduce unused rules from stylesheets and defer CSS not used for above-the-fold content to decrease bytes consumed by network activity. [Learn how to reduce unused CSS](https://developer.chrome.com/docs/lighthouse/performance/unused-css-rules/).",
        resources: [
          {
            url: "https://vercel.com/vc-ap-vercel-marketing/_next/static/immutable/chunks/2mg303pdl2h2w.css",
            detail: "22 KB",
          },
          {
            url: "https://vercel.com/vc-ap-vercel-marketing/_next/static/immutable/chunks/01cqwbua9nusj.css",
            detail: "20 KB",
          },
        ],
      },
    ],
    timeline: [
      {
        label: "LCP",
        value: 98,
      },
      {
        label: "CLS",
        value: 0,
      },
      {
        label: "TTFB",
        value: 0,
      },
      {
        label: "FCP",
        value: 35,
      },
    ],
    diagnostics: {
      renderBlocking: [],
      bootupTimeMs: 1175,
      mainThreadWorkMs: 2403,
      unusedJsBytes: 487573,
      legacyJsBytes: 0,
      thirdPartyMs: 0,
    },
  },
  {
    url: "https://react.dev",
    strategy: "mobile",
    fetchedAt: "2026-06-19T07:35:55.986Z",
    source: "live",
    scores: [
      {
        key: "performance",
        label: "Performance",
        value: 73,
        delta: "From latest run",
      },
      {
        key: "accessibility",
        label: "Accessibility",
        value: 95,
        delta: "From latest run",
      },
      {
        key: "bestPractices",
        label: "Best Practices",
        value: 100,
        delta: "From latest run",
      },
      {
        key: "seo",
        label: "SEO",
        value: 92,
        delta: "From latest run",
      },
    ],
    vitals: [
      {
        label: "LCP",
        value: "7.1 s",
        status: "Poor",
      },
      {
        label: "CLS",
        value: "0",
        status: "Good",
      },
      {
        label: "TTFB",
        value: "Root document took 10 ms",
        status: "Good",
      },
      {
        label: "FCP",
        value: "1.4 s",
        status: "Good",
      },
    ],
    opportunities: [
      {
        title: "Reduce unused JavaScript",
        priority: "High",
        savings: "1.1s",
        affectedResources: 5,
        fix: "Reduce unused JavaScript and defer loading scripts until they are required to decrease bytes consumed by network activity. [Learn how to reduce unused JavaScript](https://developer.chrome.com/docs/lighthouse/performance/unused-javascript/).",
        resources: [
          {
            url: "https://www.googletagmanager.com/gtag/js?id=G-B1E83PJ3RT",
            detail: "64 KB",
          },
          {
            url: "https://react.dev/_next/static/chunks/4ad82c5e.aa059996e264f809.js",
            detail: "45 KB",
          },
          {
            url: "https://react.dev/_next/static/chunks/811.b2e5ca620a3f883e.js",
            detail: "44 KB",
          },
          {
            url: "https://react.dev/_next/static/chunks/928-e89de0bd2e20fa8c.js",
            detail: "32 KB",
          },
          {
            url: "https://react.dev/_next/static/chunks/668-9be9de6fa7660277.js",
            detail: "26 KB",
          },
        ],
      },
      {
        title: "Reduce unused CSS",
        priority: "Low",
        savings: "16 KB",
        affectedResources: 1,
        fix: "Reduce unused rules from stylesheets and defer CSS not used for above-the-fold content to decrease bytes consumed by network activity. [Learn how to reduce unused CSS](https://developer.chrome.com/docs/lighthouse/performance/unused-css-rules/).",
        resources: [
          {
            url: "https://react.dev/_next/static/css/08c63e3f3aafb0fb.css",
            detail: "16 KB",
          },
        ],
      },
    ],
    timeline: [
      {
        label: "LCP",
        value: 95,
      },
      {
        label: "CLS",
        value: 0,
      },
      {
        label: "TTFB",
        value: 0,
      },
      {
        label: "FCP",
        value: 3,
      },
    ],
    diagnostics: {
      renderBlocking: [],
      bootupTimeMs: 724,
      mainThreadWorkMs: 1148,
      unusedJsBytes: 215127,
      legacyJsBytes: 0,
      thirdPartyMs: 0,
    },
  },
  {
    url: "https://nextjs.org",
    strategy: "mobile",
    fetchedAt: "2026-06-19T07:36:19.917Z",
    source: "live",
    scores: [
      {
        key: "performance",
        label: "Performance",
        value: 92,
        delta: "From latest run",
      },
      {
        key: "accessibility",
        label: "Accessibility",
        value: 96,
        delta: "From latest run",
      },
      {
        key: "bestPractices",
        label: "Best Practices",
        value: 96,
        delta: "From latest run",
      },
      {
        key: "seo",
        label: "SEO",
        value: 100,
        delta: "From latest run",
      },
    ],
    vitals: [
      {
        label: "LCP",
        value: "3.2 s",
        status: "Needs work",
      },
      {
        label: "CLS",
        value: "0",
        status: "Good",
      },
      {
        label: "TTFB",
        value: "Root document took 290 ms",
        status: "Good",
      },
      {
        label: "FCP",
        value: "1.5 s",
        status: "Good",
      },
    ],
    opportunities: [
      {
        title: "Reduce unused CSS",
        priority: "Low",
        savings: "12 KB",
        affectedResources: 1,
        fix: "Reduce unused rules from stylesheets and defer CSS not used for above-the-fold content to decrease bytes consumed by network activity. [Learn how to reduce unused CSS](https://developer.chrome.com/docs/lighthouse/performance/unused-css-rules/).",
        resources: [
          {
            url: "https://nextjs.org/_next/static/immutable/chunks/168r2c7alt5dg.css",
            detail: "12 KB",
          },
        ],
      },
      {
        title: "Reduce unused JavaScript",
        priority: "Low",
        savings: "88 KB",
        affectedResources: 3,
        fix: "Reduce unused JavaScript and defer loading scripts until they are required to decrease bytes consumed by network activity. [Learn how to reduce unused JavaScript](https://developer.chrome.com/docs/lighthouse/performance/unused-javascript/).",
        resources: [
          {
            url: "https://nextjs.org/_next/static/immutable/chunks/1bxl8p_g09h62.js",
            detail: "38 KB",
          },
          {
            url: "https://nextjs.org/_next/static/immutable/chunks/1s6wvg-py5m-r.js",
            detail: "27 KB",
          },
          {
            url: "https://nextjs.org/_next/static/immutable/chunks/3cdjgx-iu2c5g.js",
            detail: "23 KB",
          },
        ],
      },
    ],
    timeline: [
      {
        label: "LCP",
        value: 28,
      },
      {
        label: "CLS",
        value: 0,
      },
      {
        label: "TTFB",
        value: 0,
      },
      {
        label: "FCP",
        value: 4,
      },
    ],
    diagnostics: {
      renderBlocking: [],
      bootupTimeMs: 738,
      mainThreadWorkMs: 1539,
      unusedJsBytes: 90603,
      legacyJsBytes: 0,
      thirdPartyMs: 0,
    },
  },
];
