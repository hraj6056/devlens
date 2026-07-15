export type DiagramNodeKind =
  | "client"
  | "gateway"
  | "loadBalancer"
  | "server"
  | "service"
  | "queue"
  | "cache"
  | "database"
  | "external";

export type DiagramNode = {
  id: string;
  label: string;
  kind: DiagramNodeKind;
  description: string;
  tech: string[];
};

export type DiagramEdge = {
  source: string;
  target: string;
  label?: string;
  animated?: boolean;
};

export type DiagramGraph = {
  title: string;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
};
