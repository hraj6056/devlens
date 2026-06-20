export type CruxRating = "good" | "needs-improvement" | "poor";

export type CruxMetric = {
  key: string;
  label: string;
  /** Formatted p75 value, e.g. "2.4 s" or "0.08". */
  display: string;
  /** Raw p75 (ms for time metrics, unitless for CLS). */
  p75: number;
  rating: CruxRating;
  /** Share of real users in each bucket (0-1), good → poor. */
  distribution: [good: number, needsImprovement: number, poor: number];
};

/** Real-user (field) data from the Chrome UX Report — stable UI model. */
export type CruxReport = {
  /** Whether data is for the exact URL or fell back to the whole origin. */
  scope: "url" | "origin";
  collectionPeriod: string;
  metrics: CruxMetric[];
};
