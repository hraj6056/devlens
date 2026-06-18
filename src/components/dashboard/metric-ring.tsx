import type { AuditScore } from "@/src/features/audit/types";

type MetricRingProps = {
  score: AuditScore;
};

export function MetricRing({ score }: MetricRingProps) {
  const color = score.value >= 90 ? "#22c55e" : score.value >= 50 ? "#f59e0b" : "#ef4444";
  const glow = `${color}40`;

  return (
    <article className="panel panel-hover min-w-0 p-4">
      <div className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-4">
        <div
          className="grid size-16 place-items-center rounded-full sm:size-[68px]"
          style={{
            background: `conic-gradient(${color} ${score.value * 3.6}deg, var(--secondary) 0deg)`,
            boxShadow: `0 0 22px -4px ${glow}`,
          }}
          aria-label={`${score.label} score ${score.value}`}
        >
          <div className="bg-surface grid size-[52px] place-items-center rounded-full sm:size-14">
            <span className="text-ink font-mono text-lg font-semibold tabular-nums">{score.value}</span>
          </div>
        </div>
        <div className="min-w-0 overflow-hidden">
          <p className="text-ink truncate text-sm font-medium">{score.label}</p>
          <p className="text-muted mt-1 truncate text-xs">{score.delta}</p>
        </div>
      </div>
    </article>
  );
}
