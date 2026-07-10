#!/usr/bin/env node
// DevLens · Design System lens — prototype.
// Extracts design tokens from a Tailwind v4 / CSS-variable stylesheet, then scans a
// repo for hardcoded colors (hex / rgb / hsl) in JSX style props, Tailwind arbitrary
// values, and CSS — suggesting the nearest token.
//
// Usage: node design-lint.mjs <tokens.css> <targetDir>

import fs from "node:fs";
import path from "node:path";

const [, , tokensPath, targetDir] = process.argv;
if (!tokensPath || !targetDir) {
  console.error("usage: node design-lint.mjs <tokens.css> <targetDir>");
  process.exit(2);
}

/* ---------- color parsing + distance ---------- */

function hexToRgb(hex) {
  let h = hex.replace("#", "");
  if (h.length === 3)
    h = h
      .split("")
      .map((c) => c + c)
      .join("");
  if (h.length === 8 || h.length === 4) h = h.slice(0, h.length === 4 ? 3 : 6);
  const n = parseInt(h, 16);
  if (Number.isNaN(n) || h.length !== 6) return null;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function parseColor(str) {
  str = str.trim().toLowerCase();
  if (str.startsWith("#")) return hexToRgb(str);
  let m = /rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(str);
  if (m) return [+m[1], +m[2], +m[3]];
  m = /hsla?\(\s*([\d.]+)[\s,]+([\d.]+)%[\s,]+([\d.]+)%/.exec(str);
  if (m) return hslToRgb(+m[1], +m[2], +m[3]);
  return null;
}

function hslToRgb(h, s, l) {
  s /= 100;
  l /= 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return [255 * f(0), 255 * f(8), 255 * f(4)].map(Math.round);
}

// sRGB -> CIE Lab
function toLab([r, g, b]) {
  let R = r / 255,
    G = g / 255,
    B = b / 255;
  [R, G, B] = [R, G, B].map((v) => (v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92));
  let X = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
  let Y = R * 0.2126 + G * 0.7152 + B * 0.0722;
  let Z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  [X, Y, Z] = [X, Y, Z].map((v) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116));
  return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
}

function deltaE(a, b) {
  const la = toLab(a),
    lb = toLab(b);
  return Math.hypot(la[0] - lb[0], la[1] - lb[1], la[2] - lb[2]);
}

/* ---------- token extraction (Tailwind v4 @theme + :root/.dark) ---------- */

function extractTokens(css) {
  // --color-<name>: var(--<ref>)   and   --<ref>: <color>
  const colorMap = {}; // name -> ref
  for (const m of css.matchAll(/--color-([\w-]+):\s*var\(--([\w-]+)\)/g)) colorMap[m[1]] = m[2];

  const scopeVal = (scope) => {
    const block = new RegExp(`${scope}\\s*\\{([^}]*)\\}`).exec(css);
    const vals = {};
    if (block)
      for (const m of block[1].matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{3,8}|rgba?\([^)]+\)|hsla?\([^)]+\))/g))
        vals[m[1]] = m[2];
    return vals;
  };
  const light = scopeVal(":root");
  const dark = scopeVal("\\.dark");

  const tokens = [];
  for (const [name, ref] of Object.entries(colorMap)) {
    for (const [mode, vals] of [
      ["light", light],
      ["dark", dark],
    ]) {
      const raw = vals[ref];
      const rgb = raw && parseColor(raw);
      if (rgb) tokens.push({ name, mode, raw, rgb });
    }
  }
  return tokens;
}

/* ---------- scan ---------- */

const COLOR_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)/g;
const IGNORE_DIRS = new Set(["node_modules", ".next", ".git", "dist", "build", "coverage"]);

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith(".") && e.name !== ".") continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (!IGNORE_DIRS.has(e.name)) walk(p, out);
    } else if (/\.(tsx?|jsx?|css)$/.test(e.name)) out.push(p);
  }
  return out;
}

function classifyContext(line) {
  if (/style\s*=\s*\{/.test(line)) return "inline-style";
  if (/\[#|\[rgb|\[hsl/.test(line)) return "tailwind-arbitrary";
  if (/\.css$/.test("x")) return "css";
  return "literal";
}

function nearest(tokens, rgb) {
  let best = null;
  for (const t of tokens) {
    const d = deltaE(rgb, t.rgb);
    if (!best || d < best.d) best = { ...t, d };
  }
  return best;
}

/* ---------- run ---------- */

const tokens = extractTokens(fs.readFileSync(tokensPath, "utf8"));
const tokensFileAbs = path.resolve(tokensPath);
const files = walk(path.resolve(targetDir));

let total = 0;
const findings = [];

for (const file of files) {
  if (path.resolve(file) === tokensFileAbs) continue; // skip the token source
  const lines = fs.readFileSync(file, "utf8").split("\n");
  lines.forEach((line, i) => {
    for (const m of line.matchAll(COLOR_RE)) {
      const rgb = parseColor(m[0]);
      if (!rgb) continue;
      // skip token-var definitions (--foo: #hex)
      if (/^\s*--[\w-]+:/.test(line)) continue;
      total++;
      const near = nearest(tokens, rgb);
      findings.push({
        file: path.relative(process.cwd(), file),
        line: i + 1,
        color: m[0],
        ctx: /\.css$/.test(file) ? "css" : classifyContext(line),
        near,
      });
    }
  });
}

/* ---------- report ---------- */

const EXACT = 2.3,
  NEAR = 12;
const bucket = { replace: [], near: [], orphan: [] };
for (const f of findings) {
  if (f.near && f.near.d <= EXACT) bucket.replace.push(f);
  else if (f.near && f.near.d <= NEAR) bucket.near.push(f);
  else bucket.orphan.push(f);
}

const line = (f, tag) => `  ${f.file}:${f.line}  ${f.color.padEnd(24)} [${f.ctx}]  ${tag}`;

console.log(`\n🎨 DevLens · Design System lens (prototype)`);
console.log(
  `   tokens: ${new Set(tokens.map((t) => t.name)).size} color tokens · scanned ${files.length} files · ${total} color literals\n`,
);

console.log(`❌ REPLACE WITH TOKEN (exact match, ΔE≤${EXACT}) — ${bucket.replace.length}`);
bucket.replace.forEach((f) => console.log(line(f, `→ use \`${f.near.name}\` (${f.near.mode})`)));

console.log(`\n⚠️  NEAR A TOKEN (ΔE≤${NEAR}) — ${bucket.near.length}`);
bucket.near
  .slice(0, 30)
  .forEach((f) => console.log(line(f, `→ ~\`${f.near.name}\` (ΔE ${f.near.d.toFixed(1)})`)));

console.log(`\n🔵 NO TOKEN MATCH (candidate for a new token) — ${bucket.orphan.length}`);
bucket.orphan
  .slice(0, 30)
  .forEach((f) => console.log(line(f, `nearest \`${f.near?.name}\` ΔE ${f.near?.d.toFixed(0)}`)));

console.log(
  `\nsummary: ${bucket.replace.length} replace · ${bucket.near.length} near · ${bucket.orphan.length} orphan\n`,
);
