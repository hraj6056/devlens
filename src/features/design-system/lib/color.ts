// Color parsing, perceptual distance (ΔE), and WCAG contrast.

export type Rgb = [number, number, number];

export function hexToRgb(hex: string): Rgb | null {
  let h = hex.replace("#", "");
  if (h.length === 3 || h.length === 4) {
    h = h
      .slice(0, 3)
      .split("")
      .map((c) => c + c)
      .join("");
  } else if (h.length === 8) {
    h = h.slice(0, 6);
  }
  if (h.length !== 6) return null;
  const n = parseInt(h, 16);
  if (Number.isNaN(n)) return null;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function hslToRgb(h: number, s: number, l: number): Rgb {
  s /= 100;
  l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return [255 * f(0), 255 * f(8), 255 * f(4)].map(Math.round) as Rgb;
}

/** True if the color carries partial alpha (translucent) — not safely token-replaceable. */
export function hasAlpha(str: string): boolean {
  str = str.trim().toLowerCase();
  if (/^#([0-9a-f]{4}|[0-9a-f]{8})$/.test(str)) {
    const a = str.length === 5 ? str.slice(4) + str.slice(4) : str.slice(7);
    return parseInt(a, 16) < 255;
  }
  const m = /(?:rgba|hsla)\([^)]*[,/]\s*([\d.]+)\s*\)/.exec(str);
  return m ? Number(m[1]) < 1 : false;
}

export function parseColor(str: string): Rgb | null {
  str = String(str).trim().toLowerCase();
  if (str.startsWith("#")) return hexToRgb(str);
  let m = /rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(str);
  if (m) return [+m[1], +m[2], +m[3]];
  m = /hsla?\(\s*([\d.]+)[\s,]+([\d.]+)%[\s,]+([\d.]+)%/.exec(str);
  if (m) return hslToRgb(+m[1], +m[2], +m[3]);
  return null;
}

function toLab([r, g, b]: Rgb): Rgb {
  const [R, G, B] = [r, g, b].map((v) => {
    v /= 255;
    return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92;
  });
  let X = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
  let Y = R * 0.2126 + G * 0.7152 + B * 0.0722;
  let Z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  [X, Y, Z] = [X, Y, Z].map((v) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116));
  return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
}

/** CIE76 perceptual distance. ~2.3 ≈ just-noticeable difference. */
export function deltaE(a: Rgb, b: Rgb): number {
  const la = toLab(a);
  const lb = toLab(b);
  return Math.hypot(la[0] - lb[0], la[1] - lb[1], la[2] - lb[2]);
}

function relLuminance([r, g, b]: Rgb): number {
  const [R, G, B] = [r, g, b].map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}

/** WCAG contrast ratio (1..21). */
export function contrastRatio(a: Rgb, b: Rgb): number {
  const l1 = relLuminance(a);
  const l2 = relLuminance(b);
  const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
}
