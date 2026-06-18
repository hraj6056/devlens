export type NodeKind = "page" | "component" | "hook" | "store" | "service" | "type";

export type ComponentNode = {
  name: string;
  /** Architectural role — drives graph color/grouping. */
  kind: NodeKind;
  description: string;
  /** Names of other nodes this one renders or consumes (graph edges). */
  dependsOn: string[];
};

export type HookSpec = {
  name: string;
  purpose: string;
};

/** Structured architecture plan for a feature description — stable UI model. */
export type ArchitecturePlan = {
  source: "live" | "stub";
  feature: string;
  requirements: string[];
  folderStructure: string;
  componentTree: ComponentNode[];
  stateManagement: string;
  apiLayer: string[];
  hooks: HookSpec[];
  types: string[];
  testingStrategy: string[];
  performanceConsiderations: string[];
};
