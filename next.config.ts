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

// Multi-zones: the Bundle Analyzer is served by a separate Next app (zones/bundle)
// under /bundle. Route /bundle/* to that zone's domain. Locally it's :3001.
const BUNDLE_ZONE = process.env.BUNDLE_ZONE_DOMAIN ?? "http://localhost:3001";

const nextConfig: NextConfig = {
  turbopack: {
    root: path.resolve(__dirname),
  },
  env: {
    NEXT_PUBLIC_APP_VERSION: pkg.version,
    NEXT_PUBLIC_GIT_SHA: gitSha(),
  },
  async rewrites() {
    return [
      { source: "/bundle", destination: `${BUNDLE_ZONE}/bundle` },
      // The zone uses basePath "/bundle", so its pages AND assets (/bundle/_next/*)
      // all live under /bundle — one rule forwards everything.
      { source: "/bundle/:path*", destination: `${BUNDLE_ZONE}/bundle/:path*` },
    ];
  },
};

export default nextConfig;
