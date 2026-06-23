/**
 * Bundler-agnostic source-map resolution (Standard Source Map V3). Both profilers pull
 * maps over the *network* from the running server, so filesystem layout is irrelevant —
 * works the same whether the app was built by webpack, Turbopack, Vite, Rspack, esbuild, etc.
 *
 * The map is discovered the standard way: read the script's trailing `//# sourceMappingURL=`
 * comment and load whatever it points at — an inline data-URI, a sibling file, or a relocated
 * URL. Falls back to the `<script>.map` sibling convention when no comment is present. Never
 * throws (returns null) so a missing/mapless chunk never breaks an audit.
 */

const FETCH_TIMEOUT = 4000;
// Capture every sourceMappingURL comment; the *last* one is the active map.
const SOURCE_MAP_URL_RE = /\/\/[#@]\s*sourceMappingURL=(\S+)/g;

async function fetchText(url: string): Promise<string | null> {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), FETCH_TIMEOUT);
  try {
    const res = await fetch(url, { signal: ac.signal });
    return res.ok ? await res.text() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Decode a `data:` source-map URI (base64 or percent/plain encoded JSON). */
function parseDataUri(uri: string): unknown | null {
  try {
    const comma = uri.indexOf(",");
    if (comma < 0) return null;
    const meta = uri.slice(5, comma); // strip "data:"
    const body = uri.slice(comma + 1);
    const json = /;base64/i.test(meta)
      ? Buffer.from(body, "base64").toString("utf8")
      : decodeURIComponent(body);
    return JSON.parse(json);
  } catch {
    return null;
  }
}

/**
 * Load the source map for a compiled script URL. Tries comment discovery first (inline or
 * referenced), then the `<script>.map` sibling fallback. Returns parsed V3 JSON or null.
 */
export async function loadSourceMap(scriptUrl: string): Promise<unknown | null> {
  const text = await fetchText(scriptUrl);
  if (text) {
    let match: RegExpExecArray | null;
    let last: string | undefined;
    SOURCE_MAP_URL_RE.lastIndex = 0;
    while ((match = SOURCE_MAP_URL_RE.exec(text)) !== null) last = match[1];
    if (last) {
      if (last.startsWith("data:")) {
        const inline = parseDataUri(last);
        if (inline) return inline;
      } else {
        // Resolve relative/absolute map URL against the script's own URL.
        const mapUrl = new URL(last, scriptUrl).href;
        const raw = await fetchText(mapUrl);
        if (raw) {
          try {
            return JSON.parse(raw);
          } catch {
            /* fall through to sibling */
          }
        }
      }
    }
  }
  // Fallback: the near-universal `<script>.map` sibling convention.
  const sibling = await fetchText(`${scriptUrl}.map`);
  if (!sibling) return null;
  try {
    return JSON.parse(sibling);
  } catch {
    return null;
  }
}

/**
 * Normalize a V3 `sources` entry to a clean repo-relative path, regardless of the protocol
 * a bundler stamps in. webpack → `webpack://_N_E/./src/...`; others → `/src/...` or relative.
 * We strip the protocol/namespace prefix and anchor on the first known project root.
 */
export function sanitizeSourcePath(source: string): string {
  let s = source.replace(/^[a-z-]+:\/\/[^/]*\//i, ""); // strip `webpack://_N_E/`, `vite://`, etc.
  s = s.replace(/^\.?\//, ""); // leading ./ or /
  const anchored = /(?:^|\/)((?:src|app|packages|lib|components|node_modules)\/.*)$/.exec(s);
  return anchored ? anchored[1] : s;
}

/** webpack's own bootstrap/runtime pseudo-sources — real but never actionable. */
export function isFrameworkNoise(source: string): boolean {
  return /(^|\/)webpack\/(bootstrap|runtime)/.test(source);
}
