import type { TimelinePoint } from "@/src/features/audit/types";

type BarListProps = {
  points: TimelinePoint[];
};

export function BarList({ points }: BarListProps) {
  return (
    <div className="space-y-4">
      {points.map((point) => (
        <div key={point.label} className="min-w-0">
          <div className="mb-1.5 flex items-center justify-between text-sm">
            <span className="text-ink font-mono text-xs font-medium">{point.label}</span>
            <span className="text-muted font-mono text-xs tabular-nums">{point.value}% budget</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.04]">
            <div
              className="from-accent-dim to-accent h-full rounded-full bg-gradient-to-r"
              style={{ width: `${point.value}%`, boxShadow: "0 0 12px -2px var(--color-accent-glow)" }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
