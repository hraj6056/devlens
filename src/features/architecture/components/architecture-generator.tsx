"use client";

import { useState } from "react";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { StatusPill } from "@/src/components/dashboard/status-pill";
import { useArchitecture } from "../hooks/use-architecture";

const EXAMPLES = ["Build a Kanban board", "Build a Netflix homepage", "Build a real-time chat panel"];

export function ArchitectureGenerator() {
  const [description, setDescription] = useState("");
  const architecture = useArchitecture();
  const { mutate } = architecture;
  const plan = architecture.data;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = description.trim();
    if (value.length >= 3) mutate(value);
  }

  return (
    <div className="mx-auto w-full max-w-4xl min-w-0 space-y-4 sm:space-y-6">
      <SectionPanel title="Architecture Generator" eyebrow="Feature → plan">
        <form onSubmit={handleSubmit} className="space-y-3">
          <label className="text-sm font-medium text-slate-700" htmlFor="feature-description">
            Describe the feature
          </label>
          <textarea
            id="feature-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={3}
            placeholder="e.g. Build a Kanban board with draggable cards and columns"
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
            disabled={architecture.isPending || description.trim().length < 3}
            className="h-10 rounded-md bg-teal-700 px-4 text-sm font-semibold text-white shadow-sm hover:bg-teal-800 disabled:opacity-60"
          >
            {architecture.isPending ? "Generating…" : "Generate plan"}
          </button>
        </form>
      </SectionPanel>

      {architecture.isError ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">
          {architecture.error instanceof Error ? architecture.error.message : "Generation failed"}
        </div>
      ) : null}

      {plan ? (
        <div className="space-y-4 sm:space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill tone={plan.source === "live" ? "good" : "neutral"}>
              {plan.source === "live" ? "Gemini" : "Stub plan"}
            </StatusPill>
            <p className="min-w-0 text-sm text-slate-500">for “{plan.feature}”</p>
          </div>

          <ListPanel title="Requirements" items={plan.requirements} />

          <SectionPanel title="Folder Structure" eyebrow="Feature-first">
            <pre className="min-w-0 overflow-x-auto rounded-md bg-slate-950 p-4 font-mono text-xs leading-6 text-slate-100">
              <code>{plan.folderStructure}</code>
            </pre>
          </SectionPanel>

          <SectionPanel title="Component Tree" eyebrow="UI composition">
            <ul className="space-y-2">
              {plan.componentTree.map((node) => (
                <li key={node.name} className="rounded-md border border-slate-200 p-3">
                  <p className="font-mono text-sm font-semibold text-slate-950">{node.name}</p>
                  <p className="mt-1 text-sm text-slate-600">{node.description}</p>
                </li>
              ))}
            </ul>
          </SectionPanel>

          <SectionPanel title="State Management" eyebrow="Server vs UI">
            <p className="text-sm leading-6 text-slate-600">{plan.stateManagement}</p>
          </SectionPanel>

          <ListPanel title="API Layer" items={plan.apiLayer} eyebrow="Data flow" />

          <SectionPanel title="Hooks" eyebrow="Reusable logic">
            <ul className="space-y-2">
              {plan.hooks.map((hook) => (
                <li key={hook.name} className="rounded-md border border-slate-200 p-3">
                  <p className="font-mono text-sm font-semibold text-slate-950">{hook.name}</p>
                  <p className="mt-1 text-sm text-slate-600">{hook.purpose}</p>
                </li>
              ))}
            </ul>
          </SectionPanel>

          <SectionPanel title="Types" eyebrow="TypeScript">
            <div className="flex flex-wrap gap-2">
              {plan.types.map((type) => (
                <span
                  key={type}
                  className="rounded-md bg-slate-100 px-2.5 py-1 font-mono text-xs text-slate-700"
                >
                  {type}
                </span>
              ))}
            </div>
          </SectionPanel>

          <ListPanel title="Testing Strategy" items={plan.testingStrategy} />
          <ListPanel title="Performance Considerations" items={plan.performanceConsiderations} />
        </div>
      ) : null}
    </div>
  );
}

function ListPanel({ title, items, eyebrow }: { title: string; items: string[]; eyebrow?: string }) {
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
