import { execSync } from "node:child_process";
import path from "node:path";
import type { NextConfig } from "next";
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

// Static security headers for all routes. The Content-Security-Policy is set
// per-request (with a nonce) in proxy.ts, not here.
const securityHeaders = [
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
  },
  env: {
    NEXT_PUBLIC_APP_VERSION: pkg.version,
    NEXT_PUBLIC_GIT_SHA: gitSha(),
  },
};

export default nextConfig;
