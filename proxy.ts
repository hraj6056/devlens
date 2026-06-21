import { NextResponse, type NextRequest } from "next/server";

/**
 * Per-request nonce CSP for a strict, Observatory-A-grade policy.
 *
 * - `script-src` uses a nonce + 'strict-dynamic' (no 'unsafe-inline'/'unsafe-eval'
 *   in prod) — the directive Observatory grades hardest. Next applies the nonce to
 *   its own scripts automatically when it sees the CSP on the request.
 * - `default-src 'none'` with every needed directive set explicitly.
 * - `style-src` keeps 'unsafe-inline': DevLens renders many inline style attributes
 *   (score rings, chart widths, Recharts/React Flow/Mermaid) and nonces don't cover
 *   inline style *attributes*. This is the one remaining (minor) sub-test.
 * - `connect-src` allowlists the BYOK browser-direct hosts; the rest is same-origin.
 *
 * Requires dynamic rendering (see `export const dynamic` in app/layout.tsx).
 */
export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const isDev = process.env.NODE_ENV === "development";

  const csp = [
    "default-src 'none'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "worker-src 'self' blob:",
    "connect-src 'self' https://www.googleapis.com https://chromeuxreport.googleapis.com https://generativelanguage.googleapis.com https://api.github.com https://api.osv.dev https://*.vercel-insights.com",
    "manifest-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "upgrade-insecure-requests",
  ].join("; ");

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: [
    {
      source: "/((?!api|_next/static|_next/image|favicon.ico|logo.svg).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
