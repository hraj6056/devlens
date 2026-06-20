"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { purgeLocalData } from "@/src/lib/storage-reset";

/** Manual local-data wipe (keeps API keys). Two-click confirm — no native dialog. */
export function ResetLocalData() {
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);

  async function reset() {
    setBusy(true);
    await purgeLocalData();
    window.location.reload();
  }

  return (
    <SectionPanel title="Reset local data" eyebrow="Danger zone">
      <div className="space-y-3">
        <p className="text-muted text-sm leading-6">
          Clear all locally stored DevLens data — report history, the report archive, AI and audit caches, and
          any OPFS/IndexedDB blobs. <strong className="text-ink">Your API keys are kept.</strong> This can’t
          be undone.
        </p>
        {armed ? (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              className="bg-bad text-primary-foreground hover:bg-bad/85"
              onClick={reset}
              disabled={busy}
            >
              {busy ? "Clearing…" : "Yes, wipe local data"}
            </Button>
            <Button variant="outline" onClick={() => setArmed(false)} disabled={busy}>
              Cancel
            </Button>
          </div>
        ) : (
          <Button
            variant="outline"
            className="border-bad/30 text-bad hover:bg-bad/10"
            onClick={() => setArmed(true)}
          >
            Reset local data
          </Button>
        )}
      </div>
    </SectionPanel>
  );
}
