"use client";

import { useEffect, useState } from "react";
import { leakStep } from "@/src/features/leak-demo/garbage";

/** ⚠️ Demo route exercising DevLens's live detection — not part of the real product.
 *  Leaks + blocks on an interval so headless session profiling reliably observes it. */
export default function LeakDemoPage() {
  const [chunks, setChunks] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setChunks(leakStep()), 250);
    return () => clearInterval(id);
  }, []);
  return (
    <main style={{ padding: 40, fontFamily: "monospace" }}>
      <h1>Leak demo (garbage)</h1>
      <p>retained chunks: {chunks}</p>
    </main>
  );
}
