import type { AuditScore } from "@/src/features/audit/types";

type MetricRingProps = {
  score: AuditScore;
};

export function MetricRing({ score }: MetricRingProps) {
  const color = score.value >= 90 ? "#059669" : score.value >= 80 ? "#0f766e" : "#b45309";

  return (
    <article className="min-w-0 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <div className="grid min-w-0 gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
        <div className="min-w-0 overflow-hidden">
          <p className="text-sm font-medium text-slate-500">{score.label}</p>
          <p className="mt-2 text-sm break-words text-slate-600">{score.delta}</p>
        </div>
        <div
          className="grid size-14 place-items-center rounded-full sm:size-16 xl:size-20"
          style={{
            background: `conic-gradient(${color} ${score.value * 3.6}deg, #e2e8f0 0deg)`,
          }}
          aria-label={`${score.label} score ${score.value}`}
        >
          <div className="grid size-10 place-items-center rounded-full bg-white text-base font-semibold text-slate-950 sm:size-11 sm:text-lg xl:size-14 xl:text-xl">
            {score.value}
          </div>
        </div>
      </div>
    </article>
  );
}
