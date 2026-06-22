"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { KeysRequired } from "@/src/components/dashboard/keys-required";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { StatusPill } from "@/src/components/dashboard/status-pill";
import { useArchiveReport } from "@/src/features/history/archive";
import { useKeysStore } from "@/src/features/settings/store";
import { ReportExport } from "@/src/lib/report-export";
import { useArchitecture } from "../hooks/use-architecture";
import { architecturePlanToMarkdown } from "../markdown";

// React Flow is heavy and touches `window` — load it only on the client, after a plan exists.
const ArchitectureGraph = dynamic(() => import("./architecture-graph").then((m) => m.ArchitectureGraph), {
  ssr: false,
  loading: () => <div className="skeleton h-[460px] w-full rounded-lg" aria-hidden />,
});

const EXAMPLES = ["Build a Kanban board", "Build a Netflix homepage", "Build a real-time chat panel"];

export function ArchitectureGenerator() {
  const [description, setDescription] = useState("");
  const hasGemini = useKeysStore((state) => state.geminiKey.trim().length > 0);
  const architecture = useArchitecture();
  const { mutate } = architecture;
  const plan = architecture.data;

  useArchiveReport(
    plan
      ? {
          id: `architecture:${plan.feature}`,
          kind: "architecture",
          title: plan.feature,
          subtitle: `${plan.componentTree.length} components`,
          markdown: architecturePlanToMarkdown(plan),
        }
      : null,
  );

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = description.trim();
    if (value.length >= 3) mutate(value);
  }

  if (!hasGemini) {
    return (
      <div className="min-w-0">
        <KeysRequired engine="Gemini" />
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6">
      <SectionPanel title="Describe the feature" eyebrow="Feature → dependency & code-splitting plan">
        <form onSubmit={handleSubmit} className="space-y-3">
          <label className="text-ink text-sm font-medium" htmlFor="feature-description">
            Describe the feature
          </label>
          <Textarea
            id="feature-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={3}
            placeholder="e.g. Build a Kanban board with draggable cards and columns"
          />
          <div className="flex flex-wrap gap-2">
            {EXAMPLES.map((example) => (
              <Button
                key={example}
                type="button"
                variant="outline"
                size="sm"
                className="text-muted rounded-full"
                onClick={() => setDescription(example)}
              >
                {example}
              </Button>
            ))}
          </div>
          <Button type="submit" disabled={architecture.isPending || description.trim().length < 3}>
            {architecture.isPending ? "Generating…" : "Generate plan"}
          </Button>
        </form>
      </SectionPanel>

      {architecture.isError ? (
        <div className="border-bad/30 bg-bad/10 text-bad rounded-lg border p-4 text-sm font-medium">
          {architecture.error instanceof Error ? architecture.error.message : "Generation failed"}
        </div>
      ) : null}

      {plan ? (
        <div className="space-y-4 sm:space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill tone={plan.source === "live" ? "good" : "neutral"}>
              {plan.source === "live" ? "Gemini" : "Stub plan"}
            </StatusPill>
            <p className="text-faint min-w-0 text-sm">for “{plan.feature}”</p>
          </div>

          <ReportExport markdown={architecturePlanToMarkdown(plan)} filename="devlens-architecture.md" />

          {/* The graph is the hook — lead with it, full width. */}
          {plan.componentTree.length > 0 ? (
            <SectionPanel title="Component Graph" eyebrow="Dependency map">
              <div className="space-y-4">
                <ArchitectureGraph tree={plan.componentTree} />
                <ul className="grid gap-2 sm:grid-cols-2">
                  {plan.componentTree.map((node, i) => (
                    <li key={`${node.name}-${i}`} className="border-line rounded-md border p-3">
                      <div className="flex items-center gap-2">
                        <p className="text-ink min-w-0 truncate font-mono text-sm font-semibold">
                          {node.name}
                        </p>
                        <span className="text-faint shrink-0 font-mono text-[10px] tracking-wider uppercase">
                          {node.kind}
                        </span>
                      </div>
                      <p className="text-muted mt-1 text-sm">{node.description}</p>
                    </li>
                  ))}
                </ul>
              </div>
            </SectionPanel>
          ) : null}

          {/* Text sections in a 2-col grid to cut the long single-column scroll. */}
          <div className="grid min-w-0 gap-4 sm:gap-6 md:grid-cols-2">
            <ListPanel title="Requirements" items={plan.requirements} />
            <SectionPanel title="State Management" eyebrow="Server vs UI">
              <p className="text-muted text-sm leading-6">{plan.stateManagement}</p>
            </SectionPanel>
            <ListPanel title="API Layer" items={plan.apiLayer} eyebrow="Data flow" />
            <SectionPanel title="Hooks" eyebrow="Reusable logic">
              <ul className="space-y-2">
                {plan.hooks.map((hook, i) => (
                  <li key={`${hook.name}-${i}`} className="border-line rounded-md border p-3">
                    <p className="text-ink font-mono text-sm font-semibold">{hook.name}</p>
                    <p className="text-muted mt-1 text-sm">{hook.purpose}</p>
                  </li>
                ))}
              </ul>
            </SectionPanel>
            <ListPanel title="Testing Strategy" items={plan.testingStrategy} />
            <ListPanel title="Performance Considerations" items={plan.performanceConsiderations} />
          </div>

          <SectionPanel title="Types" eyebrow="TypeScript">
            <div className="flex flex-wrap gap-2">
              {plan.types.map((type) => (
                <span key={type} className="text-ink bg-fill rounded-md px-2.5 py-1 font-mono text-xs">
                  {type}
                </span>
              ))}
            </div>
          </SectionPanel>

          <SectionPanel title="Folder Structure" eyebrow="Feature-first">
            <pre className="min-w-0 overflow-x-auto rounded-md bg-(--code-bg) p-4 font-mono text-xs leading-6 text-(--code-fg)">
              <code>{plan.folderStructure}</code>
            </pre>
          </SectionPanel>
        </div>
      ) : null}
    </div>
  );
}

function ListPanel({ title, items, eyebrow }: { title: string; items: string[]; eyebrow?: string }) {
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
