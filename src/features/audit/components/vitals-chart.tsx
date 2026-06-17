"use client";

import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { TimelinePoint } from "../types";

/** Interactive budget-pressure chart (recharts). Lazy-loaded so it never affects initial load. */
export function VitalsChart({ points }: { points: TimelinePoint[] }) {
  return (
    <ResponsiveContainer width="100%" height={Math.max(140, points.length * 40)}>
      <BarChart data={points} layout="vertical" margin={{ top: 4, right: 12, bottom: 4, left: 4 }}>
        <XAxis type="number" domain={[0, 100]} hide />
        <YAxis
          type="category"
          dataKey="label"
          width={44}
          axisLine={false}
          tickLine={false}
          tick={{ fill: "#969ca5", fontSize: 12, fontFamily: "var(--font-mono)" }}
        />
        <Tooltip
          cursor={{ fill: "rgba(255,255,255,0.04)" }}
          contentStyle={{
            background: "#0e1014",
            border: "1px solid #23282f",
            borderRadius: 10,
            fontSize: 12,
          }}
          labelStyle={{ color: "#eceef1", fontFamily: "var(--font-mono)" }}
          itemStyle={{ color: "#c5f64e" }}
          formatter={(value) => [`${value}% budget`, ""] as [string, string]}
        />
        <Bar dataKey="value" radius={[0, 6, 6, 0]} barSize={12} isAnimationActive={false}>
          {points.map((point) => (
            <Cell key={point.label} fill="#c5f64e" />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
