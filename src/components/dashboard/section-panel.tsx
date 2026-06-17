import { Card, CardContent, CardHeader } from "@/components/ui/card";

type SectionPanelProps = {
  title: string;
  eyebrow?: string;
  children: React.ReactNode;
};

export function SectionPanel({ title, eyebrow, children }: SectionPanelProps) {
  return (
    <Card className="panel-hover border-line relative z-[1] min-w-0 border ring-0">
      <CardHeader className="flex items-baseline gap-3">
        <span className="bg-primary mt-2 h-1.5 w-1.5 shrink-0 rounded-full shadow-[0_0_10px_var(--color-accent-glow)]" />
        <div className="min-w-0">
          {eyebrow ? (
            <p className="text-faint font-mono text-[10px] font-medium tracking-[0.14em] uppercase">
              {eyebrow}
            </p>
          ) : null}
          <h2 className="font-display text-ink text-base font-semibold tracking-tight sm:text-lg">{title}</h2>
        </div>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}
