export type Tradeoff = {
  choice: string;
  tradeoff: string;
};

/** Structured frontend system design for a product/page description — stable UI model. */
export type SystemDesign = {
  source: "live" | "stub";
  system: string;
  architecture: string;
  diagram: string;
  routing: string[];
  caching: string[];
  prefetching: string[];
  pagination: string[];
  errorBoundaries: string[];
  lazyLoading: string[];
  folderStructure: string;
  dataFlow: string;
  tradeoffs: Tradeoff[];
};
