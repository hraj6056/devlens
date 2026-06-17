import type { TimelinePoint } from "@/src/features/audit/types";

type BarListProps = {
  points: TimelinePoint[];
};

export function BarList({ points }: BarListProps) {
  return (
    <div className="space-y-4">
      {points.map((point) => (
        <div key={point.label} className="min-w-0">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="font-medium text-slate-700">{point.label}</span>
            <span className="text-slate-500">{point.value}% budget</span>
          </div>
          <div className="h-2 rounded-full bg-slate-100">
            <div className="h-2 rounded-full bg-teal-700" style={{ width: `${point.value}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}
