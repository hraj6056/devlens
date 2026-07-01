import type { MetadataRoute } from "next";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://devlens-gamma.vercel.app";

// Public, indexable routes. Excludes session/private/demo routes (see robots.ts).
const ROUTES = ["", "/about", "/architecture", "/system-design", "/review", "/audit", "/bundle"];

export default function sitemap(): MetadataRoute.Sitemap {
  return ROUTES.map((path) => ({
    url: `${SITE}${path}`,
    changeFrequency: "monthly",
    priority: path === "" ? 1 : 0.7,
  }));
}
