"use client";

import { useEffect, useId, useState } from "react";

/**
 * Mermaid 11 strictly rejects special chars (parens, @, :, /, etc.) in unquoted node labels,
 * so AI-generated diagrams like `A[CDN Cache (Edge)]` fail to parse → blank/fallback. Quoting
 * the label (`A["CDN Cache (Edge)"]`) accepts any text. We wrap the inner text of the simple
 * shapes [..] (..) {..} when it carries a risky char and isn't already quoted; compound shapes
 * ([(..)], ((..)), {{..}}, [[..]]) are left untouched so cylinders/circles/etc. keep their form.
 */
function quoteRiskyLabels(src: string): string {
  const risky = /[^\w\s.-]/; // anything beyond word chars / space / dot / hyphen
  const wrap = (open: string, text: string, close: string) =>
    risky.test(text) ? `${open}"${text.replace(/"/g, "'").trim()}"${close}` : `${open}${text}${close}`;
  return src
    .replace(/\[(?![([])([^\]\n"]+?)\]/g, (_m, t) => wrap("[", t, "]"))
    .replace(/(?<![[(])\((?![([])([^)\n"]+?)\)(?![)\]])/g, (_m, t) => wrap("(", t, ")"))
    .replace(/\{(?!\{)([^}\n"]+?)\}(?!\})/g, (_m, t) => wrap("{", t, "}"));
}

/** Renders a Mermaid diagram string to SVG. Mermaid is lazy-loaded (kept out of the initial bundle). */
export function MermaidDiagram({ chart }: { chart: string }) {
  const rawId = useId();
  const renderId = `m${rawId.replace(/[^a-zA-Z0-9]/g, "")}`;
  const [svg, setSvg] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const mermaid = (await import("mermaid")).default;
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          theme: "neutral",
          // Don't let Mermaid inject its own "Syntax error" bomb SVG — we show a clean fallback.
          suppressErrorRendering: true,
        });
        // Quote risky AI-generated labels so mermaid 11's strict parser accepts them.
        const safe = quoteRiskyLabels(chart);
        // Validate first: with suppressErrors it returns false (not throws) on bad syntax.
        const ok = await mermaid.parse(safe, { suppressErrors: true });
        if (!ok) {
          if (active) setFailed(true);
          return;
        }
        const { svg } = await mermaid.render(renderId, safe);
        if (!active) return;
        setFailed(false);
        setSvg(svg);
      } catch {
        if (active) setFailed(true);
      }
    })();

    return () => {
      active = false;
    };
  }, [chart, renderId]);

  if (failed) {
    return (
      <div className="min-w-0 space-y-2">
        <p className="text-faint text-xs">Diagram couldn’t render — showing the Mermaid source:</p>
        <pre className="min-w-0 overflow-x-auto rounded-md bg-(--code-bg) p-4 font-mono text-xs leading-6 text-(--code-fg)">
          <code>{chart}</code>
        </pre>
      </div>
    );
  }

  if (!svg) {
    return <div className="bg-fill h-40 w-full animate-pulse rounded-md" aria-hidden />;
  }

  return (
    <div
      className="mermaid-diagram min-w-0 overflow-x-auto [&_svg]:mx-auto [&_svg]:h-auto [&_svg]:max-w-full"
      // SVG produced by Mermaid with securityLevel "strict" (sanitized).
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
