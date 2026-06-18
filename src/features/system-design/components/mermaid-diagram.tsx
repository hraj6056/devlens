"use client";

import { useEffect, useId, useState } from "react";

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
        mermaid.initialize({ startOnLoad: false, securityLevel: "strict", theme: "neutral" });
        const { svg } = await mermaid.render(renderId, chart);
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
      <pre className="min-w-0 overflow-x-auto rounded-md bg-[var(--code-bg)] p-4 font-mono text-xs leading-6 text-[var(--code-fg)]">
        <code>{chart}</code>
      </pre>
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
