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

const nextConfig: NextConfig = {
  turbopack: {
    root: path.resolve(__dirname),
  },
  env: {
    NEXT_PUBLIC_APP_VERSION: pkg.version,
    NEXT_PUBLIC_GIT_SHA: gitSha(),
  },
};

export default nextConfig;
