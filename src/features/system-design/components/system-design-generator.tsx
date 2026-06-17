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
      <ul className="list-disc space-y-1 pl-5 text-sm leading-6 text-slate-600">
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
          <label className="text-sm font-medium text-slate-700" htmlFor="system-description">
            Describe the system or page
          </label>
          <textarea
            id="system-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={3}
            placeholder="e.g. Build the Netflix homepage with rows of lazy-loaded titles"
            className="w-full min-w-0 rounded-md border border-slate-300 p-3 text-sm ring-teal-600 outline-none focus:ring-2"
          />
          <div className="flex flex-wrap gap-2">
            {EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => setDescription(example)}
                className="rounded-full border border-slate-300 px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                {example}
              </button>
            ))}
          </div>
          <button
            type="submit"
            disabled={design.isPending || description.trim().length < 3}
            className="h-10 rounded-md bg-teal-700 px-4 text-sm font-semibold text-white shadow-sm hover:bg-teal-800 disabled:opacity-60"
          >
            {design.isPending ? "Designing…" : "Generate design"}
          </button>
        </form>
      </SectionPanel>

      {design.isError ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">
          {design.error instanceof Error ? design.error.message : "Generation failed"}
        </div>
      ) : null}

      {result ? (
        <div className="space-y-4 sm:space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill tone={result.source === "live" ? "good" : "neutral"}>
              {result.source === "live" ? "Gemini" : "Stub design"}
            </StatusPill>
            <p className="min-w-0 text-sm text-slate-500">for “{result.system}”</p>
          </div>

          <SectionPanel title="Architecture" eyebrow="Rendering strategy">
            <p className="text-sm leading-6 text-slate-600">{result.architecture}</p>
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
            <pre className="min-w-0 overflow-x-auto rounded-md bg-slate-950 p-4 font-mono text-xs leading-6 text-slate-100">
              <code>{result.folderStructure}</code>
            </pre>
          </SectionPanel>

          <SectionPanel title="Data Flow" eyebrow="Source → UI">
            <p className="text-sm leading-6 text-slate-600">{result.dataFlow}</p>
          </SectionPanel>

          <SectionPanel title="Tradeoffs" eyebrow="Decisions">
            <ul className="space-y-2">
              {result.tradeoffs.map((item) => (
                <li key={item.choice} className="rounded-md border border-slate-200 p-3">
                  <p className="font-semibold text-slate-950">{item.choice}</p>
                  <p className="mt-1 text-sm text-slate-600">{item.tradeoff}</p>
                </li>
              ))}
            </ul>
          </SectionPanel>
        </div>
      ) : null}
    </div>
  );
}
