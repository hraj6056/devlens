"use client";

import { useState } from "react";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { StatusPill } from "@/src/components/dashboard/status-pill";
import { useSystemDesign } from "../hooks/use-system-design";
import { MermaidDiagram } from "./mermaid-diagram";

const EXAMPLES = ["Build the Netflix homepage", "Design a Twitter feed", "Design a Google Docs editor"];

function ListPanel({ title, items, eyebrow }: { title: string; items: string[]; eyebrow?: string }) {
  if (items.length === 0) return null;
  return (
    <SectionPanel title={title} eyebrow={eyebrow}>
      <ul className="text-muted list-disc space-y-1 pl-5 text-sm leading-6">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </SectionPanel>
  );
}

export function SystemDesignGenerator() {
  const [description, setDescription] = useState("");
  const design = useSystemDesign();
  const { mutate } = design;
  const result = design.data;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = description.trim();
    if (value.length >= 3) mutate(value);
  }

  return (
    <div className="mx-auto w-full max-w-4xl min-w-0 space-y-4 sm:space-y-6">
      <SectionPanel title="Frontend System Design" eyebrow="System → design + diagram">
        <form onSubmit={handleSubmit} className="space-y-3">
          <label className="text-ink text-sm font-medium" htmlFor="system-description">
            Describe the system or page
          </label>
          <textarea
            id="system-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={3}
            placeholder="e.g. Build the Netflix homepage with rows of lazy-loaded titles"
            className="border-line ring-accent w-full min-w-0 rounded-md border p-3 text-sm outline-none focus:ring-2"
          />
          <div className="flex flex-wrap gap-2">
            {EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => setDescription(example)}
                className="border-line text-muted rounded-full border px-3 py-1 text-xs font-medium hover:bg-white/[0.03]"
              >
                {example}
              </button>
            ))}
          </div>
          <button
            type="submit"
            disabled={design.isPending || description.trim().length < 3}
            className="btn-accent disabled:opacity-50"
          >
            {design.isPending ? "Designing…" : "Generate design"}
          </button>
        </form>
      </SectionPanel>

      {design.isError ? (
        <div className="border-bad/30 bg-bad/10 text-bad rounded-lg border p-4 text-sm font-medium">
          {design.error instanceof Error ? design.error.message : "Generation failed"}
        </div>
      ) : null}

      {result ? (
        <div className="space-y-4 sm:space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill tone={result.source === "live" ? "good" : "neutral"}>
              {result.source === "live" ? "Gemini" : "Stub design"}
            </StatusPill>
            <p className="text-faint min-w-0 text-sm">for “{result.system}”</p>
          </div>

          <SectionPanel title="Architecture" eyebrow="Rendering strategy">
            <p className="text-muted text-sm leading-6">{result.architecture}</p>
          </SectionPanel>

          <SectionPanel title="Architecture Diagram" eyebrow="Mermaid">
            <MermaidDiagram chart={result.diagram} />
          </SectionPanel>

          <ListPanel title="Routing" items={result.routing} />
          <ListPanel title="Caching" items={result.caching} />
          <ListPanel title="Prefetching" items={result.prefetching} />
          <ListPanel title="Pagination" items={result.pagination} />
          <ListPanel title="Error Boundaries" items={result.errorBoundaries} />
          <ListPanel title="Lazy Loading" items={result.lazyLoading} />

          <SectionPanel title="Folder Structure" eyebrow="Feature-first">
            <pre className="min-w-0 overflow-x-auto rounded-md bg-[#05060a] p-4 font-mono text-xs leading-6 text-slate-100">
              <code>{result.folderStructure}</code>
            </pre>
          </SectionPanel>

          <SectionPanel title="Data Flow" eyebrow="Source → UI">
            <p className="text-muted text-sm leading-6">{result.dataFlow}</p>
          </SectionPanel>

          <SectionPanel title="Tradeoffs" eyebrow="Decisions">
            <ul className="space-y-2">
              {result.tradeoffs.map((item) => (
                <li key={item.choice} className="border-line rounded-md border p-3">
                  <p className="text-ink font-semibold">{item.choice}</p>
                  <p className="text-muted mt-1 text-sm">{item.tradeoff}</p>
                </li>
              ))}
            </ul>
          </SectionPanel>
        </div>
      ) : null}
    </div>
  );
}
