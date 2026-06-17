import { Badge } from "@/components/ui/badge";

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
    <Badge
      variant="outline"
      className={`gap-1.5 rounded-full font-mono text-[11px] font-medium ${toneClass}`}
    >
      {children}
    </Badge>
  );
}
