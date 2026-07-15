"use client";

import { useState } from "react";
import { Loader2, Palette, Play } from "lucide-react";
import type { CssDriftItem, CssDriftResult } from "../css-drift";

function Row({ items, tag }: { items: CssDriftItem[]; tag: (i: CssDriftItem) => React.ReactNode }) {
  return (
    <ul className="border-line mt-2 divide-y divide-[var(--color-line-soft)] border-t font-mono text-xs">
      {items.map((i, k) => (
        <li key={k} className="flex items-center gap-2 py-1.5">
          <span
            className="border-line inline-block size-3 shrink-0 rounded-sm border"
            style={{ background: i.color }}
          />
          <span className="text-ink">{i.color}</span>
          <span className="text-faint">×{i.count}</span>
          <span className="ml-auto">{tag(i)}</span>
        </li>
      ))}
    </ul>
  );
}

export function CssDriftPanel() {
  const [url, setUrl] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [result, setResult] = useState<CssDriftResult | null>(null);
  const [error, setError] = useState("");

  async function run(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;
    setState("loading");
    setError("");
    setResult(null);
    try {
      const res = await fetch("/api/design-system/css-drift", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed.");
        setState("error");
        return;
      }
      setResult(data);
      setState("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed.");
      setState("error");
    }
  }

  return (
    <section className="border-line mt-6 rounded-lg border p-5">
      <h2 className="text-ink text-sm font-semibold tracking-tight">Runtime CSS color drift</h2>
      <p className="text-muted mt-1 text-xs">
        Reads a live site&apos;s CSS (via Project Wallace), extracts its custom-property tokens, and flags
        hardcoded literal colors that duplicate or drift from them. Works on any URL — no repo needed.
      </p>

      <form onSubmit={run} className="mt-4 flex gap-2">
        <input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://example.com"
          className="border-line bg-fill text-ink placeholder:text-faint focus:border-primary w-full rounded-md border px-3 py-2 text-sm outline-none"
        />
        <button
          type="submit"
          disabled={state === "loading"}
          className="bg-primary text-primary-fg inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-sm font-medium disabled:opacity-50"
        >
          {state === "loading" ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />}
          Scan CSS
        </button>
      </form>

      {state === "error" && <p className="text-bad mt-3 text-sm">{error}</p>}

      {state === "done" && result && (
        <div className="mt-4">
          <div className="text-faint flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs">
            <span>{result.tokensFound} CSS tokens</span>
            <span>{result.usedColors} hardcoded colors</span>
            <span>
              {Math.round(result.cssBytes / 1024)} KB · {result.sheets} sheets
            </span>
          </div>

          {result.replace.length > 0 && (
            <div className="mt-4">
              <p className="text-bad flex items-center gap-2 text-xs font-medium tracking-wide uppercase">
                <Palette className="size-3.5" /> Duplicates a token · use var() ({result.replace.length})
              </p>
              <Row items={result.replace} tag={(i) => <span className="text-good">→ {i.fix}</span>} />
            </div>
          )}
          {result.near.length > 0 && (
            <div className="mt-4">
              <p className="text-warn text-xs font-medium tracking-wide uppercase">
                Near a token ({result.near.length})
              </p>
              <Row
                items={result.near}
                tag={(i) => (
                  <span className="text-faint">
                    ~{i.token} ΔE {i.delta}
                  </span>
                )}
              />
            </div>
          )}
          {result.translucent.length > 0 && (
            <div className="mt-4">
              <p className="text-faint text-xs font-medium tracking-wide uppercase">
                Translucent ({result.translucent.length})
              </p>
              <Row
                items={result.translucent}
                tag={(i) => <span className="text-faint">near {i.token}</span>}
              />
            </div>
          )}
          {result.orphan.length > 0 && (
            <p className="text-faint mt-4 text-xs">
              {result.orphan.length} colors with no matching token (untokened palette).
            </p>
          )}
          {result.replace.length + result.near.length === 0 && (
            <p className="text-good mt-3 text-sm">No hardcoded colors duplicate a token.</p>
          )}
        </div>
      )}
    </section>
  );
}
