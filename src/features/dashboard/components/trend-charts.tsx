"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { MetricPoint } from "@/src/features/history/metrics-log";

const AXIS = "var(--line)";
const TICK = { fill: "var(--mutedfg)", fontSize: 10 };

function fmtDate(ts: number): string {
  return new Date(ts).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

const tooltipStyle = {
  background: "var(--card)",
  border: "1px solid var(--line)",
  borderRadius: "8px",
  fontSize: "12px",
} as const;

/** Lighthouse category scores over time for one URL. */
export function ScoreTrend({ points }: { points: MetricPoint[] }) {
  const data = points.map((p) => ({
    ts: p.ts,
    Performance: p.performance,
    Accessibility: p.accessibility,
    "Best Practices": p.bestPractices,
    SEO: p.seo,
  }));
  const lines: { key: string; color: string }[] = [
    { key: "Performance", color: "var(--accent)" },
    { key: "Accessibility", color: "var(--good)" },
    { key: "Best Practices", color: "var(--warn)" },
    { key: "SEO", color: "var(--mutedfg)" },
  ];
  return (
    <ResponsiveContainer width="100%" height={200}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
        <CartesianGrid stroke={AXIS} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="ts" tickFormatter={fmtDate} tick={TICK} stroke={AXIS} minTickGap={24} />
        <YAxis domain={[0, 100]} tick={TICK} stroke={AXIS} />
        <Tooltip contentStyle={tooltipStyle} labelFormatter={(ts) => fmtDate(Number(ts))} />
        {lines.map((l) => (
          <Line
            key={l.key}
            type="monotone"
            dataKey={l.key}
            stroke={l.color}
            strokeWidth={1.5}
            dot={{ r: 2 }}
            activeDot={{ r: 4 }}
            isAnimationActive={false}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

/** Core Web Vitals over time for one URL (LCP/FCP in seconds; INP in ms). */
export function VitalsTrend({ points }: { points: MetricPoint[] }) {
  const data = points.map((p) => ({
    ts: p.ts,
    "LCP (s)": p.lcpMs != null ? +(p.lcpMs / 1000).toFixed(2) : undefined,
    "FCP (s)": p.fcpMs != null ? +(p.fcpMs / 1000).toFixed(2) : undefined,
    "INP (ms)": p.inpMs,
  }));
  const lines: { key: string; color: string }[] = [
    { key: "LCP (s)", color: "var(--accent)" },
    { key: "FCP (s)", color: "var(--good)" },
    { key: "INP (ms)", color: "var(--warn)" },
  ];
  return (
    <ResponsiveContainer width="100%" height={200}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
        <CartesianGrid stroke={AXIS} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="ts" tickFormatter={fmtDate} tick={TICK} stroke={AXIS} minTickGap={24} />
        <YAxis tick={TICK} stroke={AXIS} />
        <Tooltip contentStyle={tooltipStyle} labelFormatter={(ts) => fmtDate(Number(ts))} />
        {lines.map((l) => (
          <Line
            key={l.key}
            type="monotone"
            dataKey={l.key}
            stroke={l.color}
            strokeWidth={1.5}
            dot={{ r: 2 }}
            activeDot={{ r: 4 }}
            isAnimationActive={false}
            connectNulls
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}
