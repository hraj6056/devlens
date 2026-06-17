type StatusPillProps = {
  children: React.ReactNode;
  tone?: "good" | "warn" | "neutral";
};

export function StatusPill({ children, tone = "neutral" }: StatusPillProps) {
  const toneClass =
    tone === "good"
      ? "border-good/30 bg-good/10 text-good"
      : tone === "warn"
        ? "border-warn/30 bg-warn/10 text-warn"
        : "border-line bg-white/[0.03] text-muted";

  return (
    <span
      className={`inline-flex min-w-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium tracking-tight ${toneClass}`}
    >
      {children}
    </span>
  );
}
