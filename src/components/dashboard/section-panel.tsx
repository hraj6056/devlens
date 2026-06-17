type SectionPanelProps = {
  title: string;
  eyebrow?: string;
  children: React.ReactNode;
};

export function SectionPanel({ title, eyebrow, children }: SectionPanelProps) {
  return (
    <section className="panel panel-hover relative z-[1] min-w-0 p-4 sm:p-5">
      <div className="mb-5 flex items-baseline gap-3">
        <span className="bg-accent mt-2 h-1.5 w-1.5 shrink-0 rounded-full shadow-[0_0_10px_var(--color-accent-glow)]" />
        <div className="min-w-0">
          {eyebrow ? (
            <p className="text-faint font-mono text-[10px] font-medium tracking-[0.14em] uppercase">
              {eyebrow}
            </p>
          ) : null}
          <h2 className="font-display text-ink text-base font-semibold tracking-tight sm:text-lg">{title}</h2>
        </div>
      </div>
      {children}
    </section>
  );
}
