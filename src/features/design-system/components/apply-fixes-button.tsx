"use client";

import { useState } from "react";
import { Eye, Loader2, Wand2 } from "lucide-react";
import type { AppliedFix } from "../types";

export function ApplyFixesButton({ count }: { count: number }) {
  const [busy, setBusy] = useState<"" | "preview" | "apply">("");
  const [applied, setApplied] = useState<AppliedFix[] | null>(null);
  const [wrote, setWrote] = useState(false);
  const [error, setError] = useState("");

  async function run(write: boolean) {
    setBusy(write ? "apply" : "preview");
    setError("");
    try {
      const res = await fetch("/api/design-system/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ write }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed.");
        return;
      }
      setApplied(data.applied);
      setWrote(data.wrote);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed.");
    } finally {
      setBusy("");
    }
  }

  if (count === 0) return null;

  return (
    <div className="mt-3">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => run(false)}
          disabled={busy !== ""}
          className="border-line text-ink hover:bg-fill inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium disabled:opacity-50"
        >
          {busy === "preview" ? <Loader2 className="size-3.5 animate-spin" /> : <Eye className="size-3.5" />}
          Preview {count} fix{count > 1 ? "es" : ""}
        </button>
        <button
          type="button"
          onClick={() => run(true)}
          disabled={busy !== ""}
          className="bg-primary text-primary-fg inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium disabled:opacity-50"
        >
          {busy === "apply" ? <Loader2 className="size-3.5 animate-spin" /> : <Wand2 className="size-3.5" />}
          Apply
        </button>
      </div>

      {error && <p className="text-bad mt-2 text-xs">{error}</p>}

      {applied && (
        <div className="mt-3">
          <p className="text-faint text-xs">
            {wrote
              ? `Wrote ${applied.length} fix(es) — re-run to verify.`
              : `Preview (${applied.length}) — nothing written.`}
          </p>
          <ul className="border-line mt-2 divide-y divide-[var(--color-line-soft)] border-t font-mono text-xs">
            {applied.map((a, i) => (
              <li key={i} className="py-1.5">
                <div className="text-muted">
                  {a.file}:{a.line}
                </div>
                <div className="text-bad mt-0.5">- {a.before}</div>
                <div className="text-good">+ {a.after}</div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
