"use client";

import { useState } from "react";
import { Check, Copy, Download, FileText } from "lucide-react";

/** Strip common Markdown syntax for a plain-text copy. */
export function stripMarkdown(md: string): string {
  return md
    .replace(/^#{1,6}\s+/gm, "") // headings
    .replace(/^\s*>\s?/gm, "") // blockquotes
    .replace(/`{1,3}/g, "") // code ticks/fences
    .replace(/\*\*(.*?)\*\*/g, "$1") // bold
    .replace(/^\s*[-*]\s+/gm, "• ") // list bullets
    .replace(/\|/g, " ") // table pipes
    .trimEnd();
}

function triggerDownload(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
  const href = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(href);
}

/**
 * Reusable export toolbar for any generated report: copy as Markdown, copy as
 * plain text, or download a `.md` file. The Markdown is written to be directly
 * usable by an AI coding agent (Claude Code, Cursor, Codex).
 */
export function ReportExport({ markdown, filename }: { markdown: string; filename: string }) {
  const [done, setDone] = useState<"md" | "txt" | null>(null);

  async function copy(kind: "md" | "txt") {
    try {
      await navigator.clipboard.writeText(kind === "md" ? markdown : stripMarkdown(markdown));
      setDone(kind);
      setTimeout(() => setDone(null), 1500);
    } catch {
      /* clipboard blocked */
    }
  }

  const btn =
    "border-line text-muted hover:text-ink hover:bg-fill inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 font-mono text-[11px] font-medium transition-colors";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={() => copy("md")} className={btn}>
        {done === "md" ? <Check className="text-good size-3.5" /> : <Copy className="size-3.5" />}
        {done === "md" ? "Copied" : "Copy Markdown"}
      </button>
      <button type="button" onClick={() => copy("txt")} className={btn}>
        {done === "txt" ? <Check className="text-good size-3.5" /> : <FileText className="size-3.5" />}
        {done === "txt" ? "Copied" : "Copy text"}
      </button>
      <button type="button" onClick={() => triggerDownload(filename, markdown)} className={btn}>
        <Download className="size-3.5" />
        Download .md
      </button>
    </div>
  );
}

/** Shared agent-directed preamble so a pasted report is immediately actionable. */
export function agentPreamble(kind: string, target?: string): string {
  return [
    `# DevLens ${kind} report`,
    "",
    `> **For an AI coding agent (Claude Code / Cursor / Codex):** this is a ${kind.toLowerCase()} report${
      target ? ` for \`${target}\`` : ""
    }. Use the findings below to improve the codebase — apply the suggested fixes to the named files/resources, then verify. Treat each finding as a task.`,
    "",
  ].join("\n");
}
