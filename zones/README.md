# zones/ — multi-zones micro-frontends

Experiment: split a self-contained feature into its own independently-deployable Next.js app (a "zone"), served under one domain via [Next.js Multi-Zones](https://nextjs.org/docs/app/guides/multi-zones).

## Zones

| Zone | Path | Port (dev) | Notes |
| --- | --- | --- | --- |
| `bundle` | `/bundle` | 3001 | Bundle Analyzer — local-only, no shared AI/keys state, ideal first carve-out. |

## How it works

- **Host** (repo root) owns `/` and proxies `/bundle/*` to the zone via `rewrites()` in `next.config.ts` (`BUNDLE_ZONE_DOMAIN`, default `http://localhost:3001`).
- **Zone** (`zones/bundle`) is a thin Next app with `basePath: "/bundle"` — Next 15+ serves its routes **and** assets under `/bundle/_next`, so nothing collides with the host's `/_next`.
- **Shared code:** the zone sets `turbopack.root` to the repo root and aliases `@/*` → `../../*`, so it imports the host's feature source (`@/src/features/bundle`), UI primitives, theme, and `Providers` directly, and resolves the host's `node_modules`. No duplication.
- **Cross-zone links** use a plain `<a>` (hard navigation) — `<Link>` would soft-navigate within one app and never cross zones.

## Run locally

```bash
# host (root)
npm run dev                      # → http://localhost:3000

# zone (from repo root, reusing the host toolchain)
node_modules/.bin/next dev zones/bundle -p 3001
# then visit http://localhost:3000/bundle (proxied to the zone)
```

## Deploy (not wired)

Each zone is a separate Vercel project; set the host's `BUNDLE_ZONE_DOMAIN` to the zone's production URL. Left unwired — this is a local POC.

## Tradeoffs

- ✅ Independent build/deploy, smaller per-app surface, framework freedom per zone.
- ⚠️ Cross-zone navigation is a hard reload. Shared code wants a real monorepo/workspace or a published package as zones multiply (here it's reused in-repo via the shared turbopack root).
