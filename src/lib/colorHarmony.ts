/** Local color-harmony scoring — no external APIs */

export type HarmonyMode = 'complementary' | 'analogous' | 'neutral' | 'monochrome';

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

export interface Hsl {
  h: number;
  s: number;
  l: number;
}

export function parseHex(hex: string): Rgb | null {
  const cleaned = hex.replace('#', '').trim();
  if (cleaned.length === 3) {
    const r = parseInt(cleaned[0] + cleaned[0], 16);
    const g = parseInt(cleaned[1] + cleaned[1], 16);
    const b = parseInt(cleaned[2] + cleaned[2], 16);
    return { r, g, b };
  }
  if (cleaned.length !== 6) return null;
  const r = parseInt(cleaned.slice(0, 2), 16);
  const g = parseInt(cleaned.slice(2, 4), 16);
  const b = parseInt(cleaned.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) return null;
  return { r, g, b };
}

export function rgbToHsl({ r, g, b }: Rgb): Hsl {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
        break;
      case gn:
        h = ((bn - rn) / d + 2) / 6;
        break;
      default:
        h = ((rn - gn) / d + 4) / 6;
    }
  }

  return { h: h * 360, s: s * 100, l: l * 100 };
}

export function hueDistance(a: number, b: number): number {
  const diff = Math.abs(a - b) % 360;
  return Math.min(diff, 360 - diff);
}

export function pairHarmonyScore(hexA: string, hexB: string): number {
  const a = parseHex(hexA);
  const b = parseHex(hexB);
  if (!a || !b) return 0.5;

  const hslA = rgbToHsl(a);
  const hslB = rgbToHsl(b);

  if (hslA.s < 12 && hslB.s < 12) {
    return 0.95;
  }

  if (hslA.s < 15 || hslB.s < 15) {
    return 0.85;
  }

  const hd = hueDistance(hslA.h, hslB.h);
  const complementary = 1 - Math.min(hd, Math.abs(hd - 180)) / 90;
  const analogous = 1 - Math.min(hd, 60) / 60;
  const triadic = 1 - Math.min(Math.abs(hd - 120), 60) / 60;

  const raw = Math.max(complementary * 0.45, analogous * 0.35, triadic * 0.35);
  const lightnessContrast = Math.min(Math.abs(hslA.l - hslB.l) / 40, 1) * 0.15;
  return Math.min(1, raw + lightnessContrast);
}

export function outfitHarmonyScore(colors: string[]): number {
  const unique = [...new Set(colors.filter(Boolean))];
  if (unique.length <= 1) return unique.length === 1 ? 0.9 : 0;

  let total = 0;
  let pairs = 0;
  for (let i = 0; i < unique.length; i++) {
    for (let j = i + 1; j < unique.length; j++) {
      total += pairHarmonyScore(unique[i], unique[j]);
      pairs += 1;
    }
  }
  return pairs ? total / pairs : 0;
}

export function inferHarmonyMode(colors: string[]): HarmonyMode {
  const hues = colors
    .map((c) => {
      const rgb = parseHex(c);
      return rgb ? rgbToHsl(rgb).h : null;
    })
    .filter((h): h is number => h !== null);

  if (hues.length === 0) return 'neutral';

  const saturations = colors
    .map((c) => {
      const rgb = parseHex(c);
      return rgb ? rgbToHsl(rgb).s : 0;
    });

  if (saturations.every((s) => s < 15)) return 'monochrome';

  const span =
    hues.length > 1
      ? Math.max(...hues.map((h) => Math.min(...hues.map((o) => hueDistance(h, o)))))
      : 0;

  if (span < 35) return 'analogous';
  if (span > 90) return 'complementary';
  return 'neutral';
}