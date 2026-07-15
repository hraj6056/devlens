import { AlertTriangle, Check, CircleDashed, Droplet, Info, X } from "lucide-react";
import type { DesignSystemReport, DriftFinding } from "../types";
import { ApplyFixesButton } from "./apply-fixes-button";

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="border-line rounded-md border px-4 py-3">
      <div className="text-ink font-mono text-xl font-semibold tracking-tight">{value}</div>
      <div className="text-faint mt-0.5 text-[11px] tracking-wide uppercase">{label}</div>
    </div>
  );
}

function FindingRow({ f, tag }: { f: DriftFinding; tag: React.ReactNode }) {
  return (
    <li className="flex flex-wrap items-center gap-x-2 gap-y-0.5 py-1 font-mono text-xs">
      <span className="text-muted">
        {f.file}:{f.line}
      </span>
      <span className="text-ink">{f.color}</span>
      <span className="text-faint">[{f.ctx}]</span>
      <span className="ml-auto">{tag}</span>
    </li>
  );
}

export function DesignSystemReportView({ report }: { report: DesignSystemReport }) {
  if (report.hosted) {
    return (
      <div className="border-line bg-fill flex items-start gap-3 rounded-lg border p-5">
        <Info className="text-primary mt-0.5 size-5 shrink-0" />
        <div>
          <p className="text-ink font-medium">Static audit runs locally</p>
          <p className="text-muted mt-1 text-sm">
            The repo scan reads your source tree, so it runs in local / self-hosted DevLens (`npm run dev`).
            There&apos;s no repo to scan on the hosted demo — use the runtime contrast panel below with any
            URL.
          </p>
        </div>
      </div>
    );
  }
  if (report.error) {
    return (
      <div className="border-line bg-fill flex items-start gap-3 rounded-lg border p-5">
        <AlertTriangle className="text-warn mt-0.5 size-5 shrink-0" />
        <div>
          <p className="text-ink font-medium">Lens couldn&apos;t run</p>
          <p className="text-muted mt-1 text-sm">{report.error}</p>
        </div>
      </div>
    );
  }

  const { contrast, drift, gate } = report;

  return (
    <div className="space-y-8">
      {/* stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Color tokens" value={report.tokenCount} />
        <Stat label="Files scanned" value={report.scannedFiles} />
        <Stat label="Contrast fails" value={contrast.failures.length} />
        <Stat label="Actionable drift" value={drift.replace.length} />
      </div>

      {/* gate */}
      <div
        className={`flex items-center gap-2.5 rounded-lg border p-4 ${
          gate.pass ? "border-good/30 text-good" : "border-bad/30 text-bad"
        }`}
      >
        {gate.pass ? <Check className="size-5" /> : <X className="size-5" />}
        <span className="font-medium">
          {gate.pass
            ? "Gate pass — no error-severity violations"
            : `Gate fail — ${gate.contrastErrors} contrast, ${gate.colorErrors} color`}
        </span>
        <span className="text-faint ml-auto font-mono text-xs">tokens: {report.tokenSourceRel}</span>
      </div>

      {/* accessibility */}
      <section>
        <h2 className="text-ink text-sm font-semibold tracking-tight">
          Accessibility · token-pair contrast (WCAG AA ≥4.5)
        </h2>
        {contrast.failures.length === 0 ? (
          <p className="text-good mt-3 flex items-center gap-2 text-sm">
            <Check className="size-4" /> All {contrast.modes.light.length + contrast.modes.dark.length} fg×bg
            pairs pass AA (light + dark).
          </p>
        ) : (
          <ul className="mt-3 space-y-1">
            {contrast.failures.map((p, i) => (
              <li key={i} className="flex items-center gap-2 font-mono text-xs">
                <X className="text-bad size-3.5 shrink-0" />
                <span className="text-ink">{p.fg}</span>
                <span className="text-faint">on</span>
                <span className="text-ink">{p.bg}</span>
                <span className="text-faint">({p.mode})</span>
                <span className="text-bad ml-auto">
                  {p.ratio}:1 {p.aaLarge ? "(large-only)" : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* color drift */}
      <section className="space-y-5">
        <h2 className="text-ink text-sm font-semibold tracking-tight">Color drift</h2>

        <div>
          <p className="text-bad flex items-center gap-2 text-xs font-medium tracking-wide uppercase">
            <X className="size-3.5" /> Replace with token · actionable ({drift.replace.length})
          </p>
          <ul className="border-line mt-2 divide-y divide-[var(--color-line-soft)] border-t">
            {drift.replace.slice(0, 30).map((f, i) => (
              <FindingRow
                key={i}
                f={f}
                tag={<span className="text-good">{f.fix ? f.fix.display : `→ ${f.near?.name}`}</span>}
              />
            ))}
            {drift.replace.length === 0 && <li className="text-faint py-2 text-xs">None.</li>}
          </ul>
          <ApplyFixesButton count={drift.replace.length} />
        </div>

        {drift.translucent.length > 0 && (
          <div>
            <p className="text-warn flex items-center gap-2 text-xs font-medium tracking-wide uppercase">
              <Droplet className="size-3.5" /> Translucent · manual review ({drift.translucent.length})
            </p>
            <p className="text-faint mt-1 text-xs">
              Alpha dropped for matching — replace by hand or add an alpha token; auto-fix would change the
              blend.
            </p>
            <ul className="mt-2">
              {drift.translucent.slice(0, 10).map((f, i) => (
                <FindingRow key={i} f={f} tag={<span className="text-faint">near {f.near?.name}</span>} />
              ))}
            </ul>
          </div>
        )}

        <div>
          <p className="text-warn flex items-center gap-2 text-xs font-medium tracking-wide uppercase">
            <AlertTriangle className="size-3.5" /> Near a token ({drift.near.length})
          </p>
          <ul className="mt-2">
            {drift.near.slice(0, 20).map((f, i) => (
              <FindingRow
                key={i}
                f={f}
                tag={
                  <span className="text-faint">
                    ~{f.near?.name} ΔE {f.near?.d.toFixed(1)}
                  </span>
                }
              />
            ))}
            {drift.near.length === 0 && <li className="text-faint py-1 text-xs">None.</li>}
          </ul>
        </div>

        <div>
          <p className="text-muted flex items-center gap-2 text-xs font-medium tracking-wide uppercase">
            <CircleDashed className="size-3.5" /> No token · new-token candidate ({drift.orphan.length})
          </p>
          <ul className="mt-2">
            {drift.orphan.slice(0, 20).map((f, i) => (
              <FindingRow key={i} f={f} tag={<span className="text-faint">nearest {f.near?.name}</span>} />
            ))}
            {drift.orphan.length === 0 && <li className="text-faint py-1 text-xs">None.</li>}
          </ul>
        </div>

        <div>
          <p className="text-faint flex items-center gap-2 text-xs font-medium tracking-wide uppercase">
            <Info className="size-3.5" /> Informational · satori / config / svg ({drift.info.length})
          </p>
          <p className="text-faint mt-1 text-xs">
            Not token-replaceable — inline styles in image generators, library theme configs, and SVG icon
            colors.
          </p>
        </div>
      </section>
    </div>
  );
}
