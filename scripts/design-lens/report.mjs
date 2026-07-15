const C = {
  dim: "\x1b[2m",
  red: "\x1b[31m",
  yellow: "\x1b[33m",
  green: "\x1b[32m",
  blue: "\x1b[34m",
  bold: "\x1b[1m",
  reset: "\x1b[0m",
};
const c = (k, s) => `${C[k]}${s}${C.reset}`;

export function render({ tokenCount, fileCount, findings, contrast, buckets, cfg }) {
  const out = [];
  out.push("");
  out.push(c("bold", "🎨 DevLens · Design System lens"));
  out.push(c("dim", `   ${tokenCount} color tokens · ${fileCount} files · ${findings.length} literals`));

  // ---- accessibility: contrast matrix ----
  out.push("");
  out.push(c("bold", `── Accessibility · token-pair contrast (WCAG AA ≥${cfg.contrast.aa}) ──`));
  if (contrast.failures.length === 0) {
    out.push(
      c(
        "green",
        `  ✓ all ${contrast.modes.light.length + contrast.modes.dark.length} fg×bg pairs pass AA (light + dark)`,
      ),
    );
  } else {
    for (const f of contrast.failures) {
      const level = f.aaLarge ? "large-only" : "fails all";
      out.push(
        c("red", `  ❌ ${f.fg} on ${f.bg} (${f.mode})  ${f.ratio}:1  — needs ≥${cfg.contrast.aa} [${level}]`),
      );
    }
  }

  // ---- color drift ----
  const line = (f, tag) => `  ${f.file}:${f.line}  ${f.color.padEnd(22)} ${c("dim", `[${f.ctx}]`)}  ${tag}`;
  out.push("");
  out.push(c("bold", "── Color drift ──"));

  out.push(c("red", `❌ replace with token — actionable, exact (${buckets.replace.length})`));
  buckets.replace.forEach((f) => out.push(line(f, `→ use \`${f.near.name}\` (${f.near.mode})`)));

  out.push("");
  out.push(c("yellow", `⚠️  near a token (${buckets.near.length})`));
  buckets.near
    .slice(0, 20)
    .forEach((f) => out.push(line(f, `→ ~\`${f.near.name}\` ΔE ${f.near.d.toFixed(1)}`)));

  out.push("");
  out.push(c("blue", `🔵 no token — candidate for a new token (${buckets.orphan.length})`));
  buckets.orphan
    .slice(0, 20)
    .forEach((f) => out.push(line(f, c("dim", `nearest \`${f.near?.name}\` ΔE ${f.near?.d.toFixed(0)}`))));

  out.push("");
  out.push(c("dim", `ℹ️  informational — satori/config, not token-replaceable (${buckets.info.length})`));
  buckets.info.slice(0, 8).forEach((f) => out.push(c("dim", line(f, `~\`${f.near?.name}\``))));

  return out.join("\n");
}
