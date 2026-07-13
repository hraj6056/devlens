import "server-only";
import { launchBrowser } from "@devlens/core";

export type RuntimeFail = {
  selector: string;
  sample: string;
  fg: string;
  bg: string;
  ratio: number;
  large: boolean;
};

export type RuntimeContrastResult = {
  ok: boolean;
  error?: string;
  url: string;
  checked: number;
  complex: number; // text over image/gradient — contrast not computable
  fails: RuntimeFail[];
};

/**
 * Runtime computed-contrast pass. Renders the URL and reads *computed* text colors
 * against the *composited* effective background — catching alpha overlays, gradients,
 * and dynamic styles that the static token matrix cannot see.
 */
export async function runtimeContrast(url: string): Promise<RuntimeContrastResult> {
  let browser: Awaited<ReturnType<typeof launchBrowser>> | null = null;
  try {
    browser = await launchBrowser();
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 900 });
    await page.goto(url, { waitUntil: "networkidle0", timeout: 30000 });

    const data = await page.evaluate(() => {
      // --- in-page helpers ---
      const parse = (c: string): [number, number, number, number] => {
        const m = /rgba?\(([^)]+)\)/.exec(c);
        if (!m) return [0, 0, 0, 0];
        const p = m[1].split(/[,/]/).map((s) => parseFloat(s));
        return [p[0], p[1], p[2], p[3] ?? 1];
      };
      const lum = (r: number, g: number, b: number) => {
        const f = [r, g, b].map((v) => {
          v /= 255;
          return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2];
      };
      const ratio = (a: [number, number, number], b: [number, number, number]) => {
        const l1 = lum(...a);
        const l2 = lum(...b);
        const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1];
        return (hi + 0.05) / (lo + 0.05);
      };
      const over = (
        fg: [number, number, number, number],
        bg: [number, number, number],
      ): [number, number, number] =>
        [0, 1, 2].map((i) => Math.round(fg[i] * fg[3] + bg[i] * (1 - fg[3]))) as [number, number, number];

      // Effective background: composite alpha layers up the ancestor chain until opaque.
      const effectiveBg = (el: Element): { rgb: [number, number, number]; complex: boolean } => {
        const layers: [number, number, number, number][] = [];
        let node: Element | null = el;
        let complex = false;
        while (node) {
          const cs = getComputedStyle(node);
          // Page-level decorative images (body/html grid overlays etc.) don't block contrast.
          const pageLevel = node === document.body || node === document.documentElement;
          if (cs.backgroundImage && cs.backgroundImage !== "none" && !pageLevel) complex = true;
          const [r, g, b, a] = parse(cs.backgroundColor);
          if (a > 0) layers.push([r, g, b, a]);
          if (a >= 1) break;
          node = node.parentElement;
        }
        let base: [number, number, number] = [255, 255, 255]; // assume white page base
        for (let i = layers.length - 1; i >= 0; i--) base = over(layers[i], base);
        return { rgb: base, complex };
      };

      const cssPath = (el: Element): string => {
        const parts: string[] = [];
        let node: Element | null = el;
        while (node && parts.length < 4) {
          let s = node.nodeName.toLowerCase();
          if (node.id) {
            s += `#${node.id}`;
            parts.unshift(s);
            break;
          }
          const cls = (node.getAttribute("class") || "").trim().split(/\s+/)[0];
          if (cls) s += `.${cls}`;
          parts.unshift(s);
          node = node.parentElement;
        }
        return parts.join(" > ");
      };

      const seen = new Set<string>();
      const fails: RuntimeFail[] = [];
      let checked = 0;
      let complexCount = 0;

      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let textNode: Node | null;
      while ((textNode = walker.nextNode())) {
        const text = (textNode.textContent || "").trim();
        if (text.length < 2) continue;
        const el = textNode.parentElement;
        if (!el) continue;
        const cs = getComputedStyle(el);
        if (cs.visibility === "hidden" || cs.display === "none" || +cs.opacity === 0) continue;
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;

        const key = cssPath(el) + "|" + cs.color;
        if (seen.has(key)) continue;
        seen.add(key);

        const { rgb: bg, complex } = effectiveBg(el);
        if (complex) {
          complexCount++;
          continue;
        }
        const fgParsed = parse(cs.color);
        const fg = over(fgParsed, bg);
        checked++;

        const size = parseFloat(cs.fontSize);
        const bold = +cs.fontWeight >= 700;
        const large = size >= 24 || (size >= 18.66 && bold);
        const need = large ? 3 : 4.5;
        const r = ratio(fg, bg);
        if (r < need) {
          fails.push({
            selector: cssPath(el),
            sample: text.slice(0, 40),
            fg: `rgb(${fg.join(",")})`,
            bg: `rgb(${bg.join(",")})`,
            ratio: Math.round(r * 100) / 100,
            large,
          });
        }
      }
      return { checked, complex: complexCount, fails: fails.slice(0, 100) };
    });

    return { ok: true, url, ...data };
  } catch (e) {
    return {
      ok: false,
      url,
      checked: 0,
      complex: 0,
      fails: [],
      error: e instanceof Error ? e.message : String(e),
    };
  } finally {
    await browser?.close();
  }
}
