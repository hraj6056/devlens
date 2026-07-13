"use client";

import { useState } from "react";
import { Check, Loader2, Play, X } from "lucide-react";
import type { RuntimeContrastResult } from "../runtime";

export function RuntimeContrastPanel() {
  const [url, setUrl] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [result, setResult] = useState<RuntimeContrastResult | null>(null);
  const [error, setError] = useState("");

  async function run(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;
    setState("loading");
    setError("");
    setResult(null);
    try {
      const res = await fetch("/api/design-system/runtime-contrast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Request failed.");
        setState("error");
        return;
      }
      setResult(data);
      setState("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed.");
      setState("error");
    }
  }

  return (
    <section className="border-line mt-10 rounded-lg border p-5">
      <h2 className="text-ink text-sm font-semibold tracking-tight">
        Runtime contrast · computed styles (CDP)
      </h2>
      <p className="text-muted mt-1 text-xs">
        Renders a URL and checks <em>computed</em> text color against the <em>composited</em> background —
        catches alpha overlays, gradients, and dynamic styles the token matrix can&apos;t see.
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
          Run
        </button>
      </form>

      {state === "error" && <p className="text-bad mt-3 text-sm">{error}</p>}

      {state === "done" && result && (
        <div className="mt-4">
          <div className="text-faint flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs">
            <span>{result.checked} text nodes checked</span>
            <span>{result.complex} skipped (image/gradient bg)</span>
            <span className={result.fails.length ? "text-bad" : "text-good"}>
              {result.fails.length} contrast fails
            </span>
          </div>
          {result.fails.length === 0 ? (
            <p className="text-good mt-3 flex items-center gap-2 text-sm">
              <Check className="size-4" /> No computed-contrast failures.
            </p>
          ) : (
            <ul className="border-line mt-3 divide-y divide-[var(--color-line-soft)] border-t">
              {result.fails.map((f, i) => (
                <li key={i} className="py-1.5 font-mono text-xs">
                  <div className="flex items-center gap-2">
                    <X className="text-bad size-3.5 shrink-0" />
                    <span className="text-muted truncate">{f.selector}</span>
                    <span className="text-bad ml-auto shrink-0">
                      {f.ratio}:1 {f.large ? "(large)" : ""}
                    </span>
                  </div>
                  <div className="text-faint mt-0.5 pl-5">
                    “{f.sample}” · <span style={{ color: f.fg }}>{f.fg}</span> on {f.bg}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
