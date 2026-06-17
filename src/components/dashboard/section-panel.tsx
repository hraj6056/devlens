type SectionPanelProps = {
  title: string;
  eyebrow?: string;
  children: React.ReactNode;
};

export function SectionPanel({ title, eyebrow, children }: SectionPanelProps) {
  return (
    <section className="min-w-0 rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-5">
        {eyebrow ? <p className="text-xs font-semibold text-slate-500 uppercase">{eyebrow}</p> : null}
        <h2 className="text-base font-semibold tracking-normal text-slate-950 sm:text-lg">{title}</h2>
      </div>
      {children}
    </section>
  );
}
