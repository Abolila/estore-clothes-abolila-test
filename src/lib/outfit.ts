import { outfitHarmonyScore, pairHarmonyScore } from '@/lib/colorHarmony';

export const OUTFIT_SLOTS = [
  'blouse',
  'jacket',
  'shirt',
  'trousers',
  'shoes',
  'belt',
  'boots',
] as const;

export type OutfitSlot = (typeof OUTFIT_SLOTS)[number];

export const GENDERS = ['men', 'women', 'kids'] as const;
export type OutfitGender = (typeof GENDERS)[number];

export const OCCASIONS = [
  'casual',
  'work',
  'formal',
  'evening',
  'outdoor',
] as const;

export const STYLES = [
  'classic',
  'modern',
  'minimal',
  'elegant',
  'street',
] as const;

export interface OutfitVariant {
  id: string;
  size: string | null;
  color: string | null;
  colorHex: string | null;
  stock: number;
}

export interface OutfitProduct {
  id: string;
  slug: string;
  name: string;
  price: number;
  image?: string;
  images?: string[];
  outfitSlot: OutfitSlot;
  colorHex: string;
  styleTags: string[];
  occasionTags: string[];
  variant?: OutfitVariant;
}

export interface OutfitSuggestion {
  id: string;
  items: OutfitProduct[];
  harmonyScore: number;
  totalPrice: number;
  matchScore: number;
}

function parseTags(json: string | null | undefined): string[] {
  if (!json) return [];
  try {
    const parsed = JSON.parse(json);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function productToOutfitItem(
  p: {
    id: string;
    slug: string;
    price: number | string;
    outfitSlot: string | null;
    styleTags: string | null;
    occasionTags: string | null;
    translations: { name: string }[];
    images: { url: string }[];
    variants: { id?: string; size?: string | null; color?: string | null; colorHex: string | null; stock: number }[];
  }
): OutfitProduct | null {
  if (!p.outfitSlot || !OUTFIT_SLOTS.includes(p.outfitSlot as OutfitSlot)) return null;
  const variant = p.variants.find((v) => v.stock > 0 && v.colorHex) ?? p.variants.find((v) => v.stock > 0) ?? p.variants[0];
  const price = Number(p.price);
  if (!Number.isFinite(price)) return null;
  return {
    id: p.id,
    slug: p.slug,
    name: p.translations[0]?.name || p.slug,
    price,
    image: p.images[0]?.url,
    images: p.images.map((img) => img.url).filter(Boolean),
    outfitSlot: p.outfitSlot as OutfitSlot,
    colorHex: variant?.colorHex || '#808080',
    styleTags: parseTags(p.styleTags),
    occasionTags: parseTags(p.occasionTags),
    variant: variant?.id
      ? {
          id: variant.id,
          size: variant.size ?? null,
          color: variant.color ?? null,
          colorHex: variant.colorHex,
          stock: variant.stock,
        }
      : undefined,
  };
}

function tagMatchScore(
  productTags: string[],
  selected: string[]
): number {
  if (selected.length === 0) return 1;
  if (productTags.length === 0) return 0.5;
  const hits = selected.filter((t) => productTags.includes(t)).length;
  return hits / selected.length;
}

function buildCombinations<T>(groups: T[][]): T[][] {
  if (groups.length === 0) return [[]];
  const [first, ...rest] = groups;
  const restCombos = buildCombinations(rest);
  const result: T[][] = [];
  for (const item of first) {
    for (const combo of restCombos) {
      result.push([item, ...combo]);
    }
  }
  return result;
}

export function suggestOutfits(
  catalog: OutfitProduct[],
  opts: {
    gender: OutfitGender;
    occasions: string[];
    styles: string[];
    preferredColors?: string[];
    limit?: number;
  }
): OutfitSuggestion[] {
  const { gender, occasions, styles, preferredColors = [], limit = 6 } = opts;

  const filtered = catalog.filter((p) => {
    const stylesOk = styles.length === 0 || p.styleTags.some((t) => styles.includes(t));
    const occOk =
      occasions.length === 0 || p.occasionTags.some((t) => occasions.includes(t));
    return stylesOk && occOk;
  });

  const bySlot = new Map<OutfitSlot, OutfitProduct[]>();
  for (const slot of OUTFIT_SLOTS) {
    const items = filtered.filter((p) => p.outfitSlot === slot);
    if (items.length) bySlot.set(slot, items.slice(0, 4));
  }

  const coreSlots: OutfitSlot[] =
    gender === 'women'
      ? ['blouse', 'trousers', 'jacket', 'shoes', 'belt']
      : gender === 'kids'
        ? ['shirt', 'trousers', 'shoes']
        : ['shirt', 'trousers', 'jacket', 'shoes', 'belt'];

  const footwareSlot: OutfitSlot = occasions.includes('outdoor') ? 'boots' : 'shoes';

  const slotsToFill = [...new Set([...coreSlots, footwareSlot])].filter((s) =>
    bySlot.has(s)
  );

  if (slotsToFill.length < 2) return [];

  const groups = slotsToFill.map((slot) => bySlot.get(slot)!);
  const combos = buildCombinations(groups);

  const scored: OutfitSuggestion[] = combos.map((items, index) => {
    const colors = items.map((i) => i.colorHex);
    const harmony = outfitHarmonyScore(colors);
    const styleScore =
      items.reduce((s, i) => s + tagMatchScore(i.styleTags, styles), 0) / items.length;
    const occScore =
      items.reduce((s, i) => s + tagMatchScore(i.occasionTags, occasions), 0) /
      items.length;

    let colorPref = 0.5;
    if (preferredColors.length > 0) {
      const prefHits = items.filter((i) =>
        preferredColors.some((c) => pairColorPref(i.colorHex, c))
      ).length;
      colorPref = prefHits / items.length;
    }

    const matchScore = styleScore * 0.35 + occScore * 0.35 + colorPref * 0.15 + harmony * 0.15;
    const totalPrice = items.reduce((s, i) => s + Number(i.price), 0);

    return {
      id: `outfit-${index}-${items.map((i) => i.id).join('-')}`,
      items,
      harmonyScore: harmony,
      totalPrice,
      matchScore,
    };
  });

  scored.sort((a, b) => b.matchScore - a.matchScore || b.harmonyScore - a.harmonyScore);
  return scored.slice(0, limit);
}

function pairColorPref(hex: string, pref: string): boolean {
  const p = pref.startsWith('#') ? pref : `#${pref}`;
  return pairHarmonyScore(hex, p) > 0.7;
}