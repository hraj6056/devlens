"use client";

import Link from "next/link";
import { useKeysStore } from "@/src/features/settings/store";

function Row({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="flex items-center gap-2">
        <span
          className={`size-2 rounded-full ${ok ? "bg-good shadow-[0_0_8px_#57e08f]" : "bg-bad shadow-[0_0_8px_#ff647c]"}`}
        />
        <span className="text-muted font-mono text-[11px]">{label}</span>
      </span>
      <span className={`font-mono text-[10px] ${ok ? "text-faint" : "text-bad"}`}>
        {ok ? "live" : "no key"}
      </span>
    </div>
  );
}

export function EngineStatus() {
  const hasPageSpeed = useKeysStore((s) => s.pagespeedKey.trim().length > 0);
  const hasGemini = useKeysStore((s) => s.geminiKey.trim().length > 0);

  return (
    <Link
      href="/settings"
      className="border-line-soft hover:border-line mt-auto block rounded-lg border bg-white/[0.02] p-3 transition-colors"
      suppressHydrationWarning
    >
      <div className="space-y-1.5" suppressHydrationWarning>
        <Row label="PageSpeed" ok={hasPageSpeed} />
        <Row label="Gemini" ok={hasGemini} />
      </div>
      {hasPageSpeed && hasGemini ? (
        <p className="text-faint mt-2 text-[11px]">Live engines connected</p>
      ) : (
        <p className="text-bad mt-2 text-[11px]">Add API keys in Settings →</p>
      )}
    </Link>
  );
}
