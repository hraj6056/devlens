"use client";

import { useState } from "react";
import { Sparkles, ImageUp, ArrowLeft, ArrowRight } from "lucide-react";
import { SystemDesignGenerator } from "./system-design-generator";
import { DiagramVisualizer } from "@/src/features/diagram-visualizer/components/diagram-visualizer";

type Mode = "generate" | "import";

const OPTIONS: { id: Mode; label: string; icon: typeof Sparkles; desc: string }[] = [
  {
    id: "generate",
    label: "Generate from scratch",
    icon: Sparkles,
    desc: "Describe a frontend system in words — get a data-fetching & caching design with a diagram.",
  },
  {
    id: "import",
    label: "Import a diagram",
    icon: ImageUp,
    desc: "Upload a screenshot of an existing architecture — AI turns it into an explorable, annotated graph.",
  },
];

export function SystemDesignModes() {
  const [mode, setMode] = useState<Mode | null>(null);

  if (!mode) {
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        {OPTIONS.map((o) => {
          const Icon = o.icon;
          return (
            <button
              key={o.id}
              type="button"
              onClick={() => setMode(o.id)}
              className="border-line hover:border-primary hover:bg-fill group flex flex-col items-start rounded-xl border p-6 text-left transition-colors"
            >
              <span className="bg-fill text-primary group-hover:bg-primary group-hover:text-primary-fg mb-4 rounded-lg p-2.5 transition-colors">
                <Icon className="size-5" />
              </span>
              <span className="text-ink flex items-center gap-1.5 font-semibold">
                {o.label}
                <ArrowRight className="text-faint size-4 transition-transform group-hover:translate-x-0.5" />
              </span>
              <span className="text-muted mt-1.5 text-sm leading-6">{o.desc}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => setMode(null)}
        className="text-faint hover:text-ink mb-6 inline-flex items-center gap-1.5 text-sm transition-colors"
      >
        <ArrowLeft className="size-4" /> Options
      </button>
      {mode === "generate" ? <SystemDesignGenerator /> : <DiagramVisualizer />}
    </div>
  );
}
