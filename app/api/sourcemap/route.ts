import { z } from "zod";
import { resolvePosition } from "@/src/features/sourcemap/resolve";

// source-map-js is pure JS but kept on the Node runtime for parity + larger bodies.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  // The source map: a JSON object or a stringified map.
  map: z.union([z.string(), z.record(z.string(), z.unknown())]),
  line: z.number().int().positive(),
  column: z.number().int().min(0).optional(),
});

/**
 * CLI-friendly source-map resolution. POST a .map (object or string) plus a
 * minified line/column; get back the original source/line/column/name (+ snippet
 * if the map embeds sourcesContent). Stateless, no auth — the map is supplied per
 * request, nothing is stored.
 *
 *   curl -X POST $URL/api/sourcemap \
 *     -H 'content-type: application/json' \
 *     -d "{\"map\": $(cat app.js.map), \"line\": 1, \"column\": 4200}"
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid body." }, { status: 400 });
  }
  try {
    const result = resolvePosition(parsed.data.map, parsed.data.line, parsed.data.column ?? 0);
    if (!result.source) {
      return Response.json({ error: "No original position for that line/column." }, { status: 404 });
    }
    return Response.json(result);
  } catch {
    return Response.json({ error: "Could not parse the source map." }, { status: 400 });
  }
}
