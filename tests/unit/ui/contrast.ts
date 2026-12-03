// WCAG 2 contrast helpers for the contrast test. Colours are sRGB triples, 0 to 255.

export type Rgb = readonly [number, number, number];

/** "#1b1530" or "#1B1530" as an sRGB triple. Throws on anything else. */
export function parseHex(hex: string): Rgb {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex.trim());
  if (match === null) throw new Error(`Not a 6-digit hex colour: ${hex}`);
  return [parseInt(match[1]!, 16), parseInt(match[2]!, 16), parseInt(match[3]!, 16)];
}

/** `top` at `alpha` (0 to 1) painted over an opaque `base`, mixed in sRGB as browsers do. */
export function over(top: Rgb, alpha: number, base: Rgb): Rgb {
  const a = Math.min(1, Math.max(0, alpha));
  return [0, 1, 2].map((i) => top[i]! * a + base[i]! * (1 - a)) as unknown as Rgb;
}

function channel(value: number): number {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** WCAG relative luminance, 0 (black) to 1 (white). */
export function luminance([r, g, b]: Rgb): number {
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** WCAG contrast ratio, 1 to 21. Order of the arguments does not matter. */
export function contrastRatio(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** The value of `--name` in a CSS source, trimmed. Throws when it is missing. */
export function cssVar(css: string, name: string): string {
  const match = new RegExp(`--${name}:\\s*([^;]+);`).exec(css);
  if (match === null) throw new Error(`Missing CSS variable --${name}`);
  return match[1]!.trim();
}

/** "12%" as 0.12 and "0.035" as 0.035. */
export function toFraction(value: string): number {
  const n = value.endsWith('%') ? Number(value.slice(0, -1)) / 100 : Number(value);
  if (!Number.isFinite(n)) throw new Error(`Not a number or percentage: ${value}`);
  return n;
}
