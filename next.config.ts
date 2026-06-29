import { execSync } from "node:child_process";
import path from "node:path";
import type { NextConfig } from "next";
import { withWorkflow } from "workflow/next";
import pkg from "./package.json" with { type: "json" };

/** Short commit SHA at build time: Vercel's env on deploy, local git otherwise. */
function gitSha(): string {
  const fromVercel = process.env.VERCEL_GIT_COMMIT_SHA;
  if (fromVercel) return fromVercel.slice(0, 7);
  try {
    return execSync("git rev-parse --short HEAD").toString().trim();
  } catch {
    return "dev";
  }
}

// Content-Security-Policy. `connect-src` must allow the BYOK browser-direct calls
// (Google PageSpeed/CrUX, Gemini, GitHub, OSV) + Vercel analytics; the bundlephobia/
// observatory/css/sourcemap/heap calls are same-origin (/api). 'unsafe-inline'/'eval'
// are needed for Next's hydration + chart/diagram libs (mermaid). A nonce-based CSP
// grades higher (A+) but forces fully dynamic rendering — every route SSR, no static
// CDN cache (~10x TTFB). Not worth it for a BYOK client-side perf tool; keep static.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "worker-src 'self' blob:",
  "connect-src 'self' https://www.googleapis.com https://chromeuxreport.googleapis.com https://generativelanguage.googleapis.com https://api.github.com https://api.osv.dev https://*.vercel-insights.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  "upgrade-insecure-requests",
].join("; ");

// Static security headers for all routes.
const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  turbopack: {
    root: path.resolve(__dirname),
  },
  // Emit client source maps ONLY when DEVLENS_SOURCEMAPS=1 (set in the CI audit job).
  // Never on Vercel deploys → minified source is never published. Lets `devlens run`
  // map unused-JS chunks back to source against the local build's sibling .map files.
  productionBrowserSourceMaps: process.env.DEVLENS_SOURCEMAPS === "1",
  // Workspace packages ship raw TS (no build step); Next must transpile them.
  // @devlens/core's puppeteer/chromium deps stay external (serverExternalPackages).
  transpilePackages: ["@devlens/schema", "@devlens/core", "@devlens/lint", "@devlens/bundle"],
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // Keep the headless-Chromium deps external so their native binary isn't
  // bundled/mangled — required for the /api/heap-capture Node function.
  serverExternalPackages: ["@sparticuz/chromium", "puppeteer-core", "@axe-core/puppeteer", "axe-core"],
  // The chromium binary lives in @sparticuz/chromium/bin and is loaded at runtime
  // via a fs path (not a require), so file tracing misses it. Force-include the
  // whole package into the heap-capture function's deployment bundle.
  outputFileTracingIncludes: {
    "/api/heap-capture": ["./node_modules/@sparticuz/chromium/**/*"],
    "/api/audit-runner": [
      "./node_modules/@sparticuz/chromium/**/*",
      "./node_modules/axe-core/**/*",
      "./node_modules/@axe-core/**/*",
    ],
    // The durable audit workflow runs runRuntimeAudit inside its step route — trace the
    // chromium + axe binaries into it too, else the headless browser is missing on Vercel.
    "/.well-known/workflow/v1/step": [
      "./node_modules/@sparticuz/chromium/**/*",
      "./node_modules/axe-core/**/*",
      "./node_modules/@axe-core/**/*",
    ],
  },
  env: {
    NEXT_PUBLIC_APP_VERSION: pkg.version,
    NEXT_PUBLIC_GIT_SHA: gitSha(),
  },
};

// withWorkflow enables the Workflow SDK's "use workflow"/"use step" durability transform
// (prototype: src/features/audit/workflow). Inert for every other route.
export default withWorkflow(nextConfig);
