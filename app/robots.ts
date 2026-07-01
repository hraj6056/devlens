import type { MetadataRoute } from "next";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://devlens-gamma.vercel.app";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Session-scoped, private, or demo routes — not for indexing.
      disallow: ["/settings", "/memory", "/reports", "/leak-demo", "/pipeline"],
    },
    sitemap: `${SITE}/sitemap.xml`,
  };
}
