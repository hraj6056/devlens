import type { Dep } from "./types";

export type AltSuggestion = {
  name: string;
  version: string;
  /** Recommended lighter replacement(s). */
  to: string;
  /** Why / rough win. */
  note: string;
};

/**
 * Curated "this dep has a lighter/modern alternative" map. Instant (no network),
 * unlike bundlephobia which rate-limits. Keyed by exact npm package name.
 */
const ALTERNATIVES: Record<string, { to: string; note: string }> = {
  moment: { to: "dayjs / date-fns", note: "moment is ~290 KB and immutable-unfriendly; dayjs ≈ 7 KB" },
  "moment-timezone": { to: "dayjs + timezone plugin", note: "drops the large tz data bundle" },
  lodash: { to: "es-toolkit / lodash-es (per-method)", note: "tree-shake or swap; full lodash ≈ 70 KB" },
  underscore: { to: "es-toolkit / native", note: "modern runtimes cover most of it" },
  axios: { to: "native fetch / ofetch", note: "fetch is built-in; ofetch ≈ 5 KB" },
  request: { to: "native fetch / ofetch", note: "request is deprecated + heavy" },
  uuid: { to: "crypto.randomUUID()", note: "built into Node 16+ and browsers — zero deps" },
  classnames: { to: "clsx", note: "clsx is a smaller drop-in" },
  "query-string": { to: "URLSearchParams", note: "native, no dependency" },
  jquery: { to: "native DOM APIs", note: "rarely needed in modern apps" },
  "core-js": { to: "drop polyfills for modern targets", note: "large; trim browserslist" },
};

/** Map scanned deps to curated lighter-alternative suggestions. */
export function findAlternatives(deps: Dep[]): AltSuggestion[] {
  return deps.flatMap((d) => {
    const alt = ALTERNATIVES[d.name];
    return alt ? [{ name: d.name, version: d.version, ...alt }] : [];
  });
}
