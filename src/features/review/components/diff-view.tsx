"use client";

import { useMemo, useState } from "react";
import { Check, Copy } from "lucide-react";
import { changedCount, diffLines, type DiffRow } from "../diff";

function leftBg(type: DiffRow["type"]) {
  return type === "del" ? "bg-bad/10" : "";
}
function rightBg(row: DiffRow) {
  if (row.type === "add") return "bg-good/10";
  if (row.type === "del" && row.right !== undefined) return "bg-good/10"; // changed line
  return "";
}

function Side({ no, code, bg, sign }: { no?: number; code?: string; bg: string; sign: string }) {
  return (
    <div className={`flex min-w-0 ${bg}`}>
      <span className="text-faint w-9 shrink-0 px-2 text-right text-[10px] leading-6 tabular-nums select-none">
        {no ?? ""}
      </span>
      <span className="text-line w-3 shrink-0 text-center leading-6 select-none">{sign}</span>
      <pre className="text-ink min-w-0 flex-1 overflow-visible px-1 leading-6 whitespace-pre">
        <code>{code ?? ""}</code>
      </pre>
    </div>
  );
}

export function DiffView({ original, improved }: { original: string; improved: string }) {
  const rows = useMemo(() => diffLines(original, improved), [original, improved]);
  const changes = changedCount(rows);
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(improved);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard blocked — no-op
    }
  }

  return (
    <div className="border-line min-w-0 overflow-hidden rounded-lg border">
      <div className="border-line bg-surface flex items-center justify-between gap-2 border-b px-3 py-2">
        <div className="text-faint flex items-center gap-3 font-mono text-[11px] tracking-wide uppercase">
          <span>Original</span>
          <span className="text-line">→</span>
          <span className="text-accent">Improved</span>
          <span className="text-faint normal-case">· {changes} changed</span>
        </div>
        <button
          type="button"
          onClick={copy}
          className="text-muted hover:text-ink inline-flex items-center gap-1.5 font-mono text-[11px] transition-colors"
        >
          {copied ? <Check className="text-good size-3.5" /> : <Copy className="size-3.5" />}
          {copied ? "Copied" : "Copy improved"}
        </button>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[640px] font-mono text-xs">
          {/* Column headers */}
          <div className="border-line text-faint grid grid-cols-2 border-b text-[10px]">
            <div className="border-line border-r px-3 py-1.5 tracking-wider uppercase">Original</div>
            <div className="px-3 py-1.5 tracking-wider uppercase">Improved</div>
          </div>
          {rows.map((row, i) => (
            <div key={i} className="border-line/40 grid grid-cols-2 border-b last:border-b-0">
              <div className="border-line/60 border-r">
                <Side
                  no={row.leftNo}
                  code={row.left}
                  bg={leftBg(row.type)}
                  sign={row.type === "del" ? "-" : ""}
                />
              </div>
              <div>
                <Side
                  no={row.rightNo}
                  code={row.right}
                  bg={rightBg(row)}
                  sign={row.type === "add" || (row.type === "del" && row.right !== undefined) ? "+" : ""}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
