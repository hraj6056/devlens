export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type SizeResult = { name: string; version: string; size: number; gzip: number };

// In-memory cache (per warm lambda) — bundlephobia rate-limits hard, so reuse results.
const cache = new Map<string, SizeResult>();

/**
 * Cached proxy for bundlephobia's package-size API. Browser → here → bundlephobia
 * (CORS-blocked + rate-limited if called directly from the client). One package
 * per request; results cached by `package@version`.
 */
export async function GET(request: Request) {
  const pkg = new URL(request.url).searchParams.get("package")?.trim();
  if (!pkg) return Response.json({ error: "Missing ?package" }, { status: 400 });
  // Allow only npm-ish names (+ optional @version) — no arbitrary passthrough.
  if (!/^(@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*(@[\w.-]+)?$/i.test(pkg)) {
    return Response.json({ error: "Invalid package name" }, { status: 400 });
  }

  const cached = cache.get(pkg);
  if (cached) return Response.json(cached);

  try {
    const res = await fetch(`https://bundlephobia.com/api/size?package=${encodeURIComponent(pkg)}`, {
      headers: { "User-Agent": "DevLens", "X-Bundlephobia-User": "DevLens" },
      signal: AbortSignal.timeout(15_000),
    });
    if (res.status === 429)
      return Response.json({ error: "bundlephobia rate limit — try again shortly." }, { status: 429 });
    if (!res.ok) return Response.json({ error: `bundlephobia error (${res.status})` }, { status: 502 });
    const raw = (await res.json()) as { name?: string; version?: string; size?: number; gzip?: number };
    const result: SizeResult = {
      name: raw.name ?? pkg,
      version: raw.version ?? "",
      size: raw.size ?? 0,
      gzip: raw.gzip ?? 0,
    };
    cache.set(pkg, result);
    return Response.json(result);
  } catch {
    return Response.json({ error: "Could not reach bundlephobia." }, { status: 502 });
  }
}
