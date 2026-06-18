import path from "node:path";
import type { NextConfig } from "next";

const repoRoot = path.resolve(__dirname, "../..");

/**
 * Bundle-Analyzer zone (multi-zones micro-frontend).
 *
 * - `basePath: "/bundle"` namespaces every route AND its assets under /bundle
 *   (Next 15+ serves `_next` under the basePath), so they never collide with
 *   the host app's `/_next`. No separate assetPrefix needed.
 * - `turbopack.root` points at the host repo so this thin app can import the
 *   shared feature source (`@/src/features/bundle`, UI primitives) and resolve
 *   the host's node_modules — the docs' "share code via a monorepo" approach.
 */
const nextConfig: NextConfig = {
  basePath: "/bundle",
  turbopack: {
    root: repoRoot,
  },
};

export default nextConfig;
