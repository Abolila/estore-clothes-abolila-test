export type SizeChartKind = 'men' | 'women' | 'kids' | 'shoes' | 'bottoms';

export type ClothingChart = {
  kind: 'clothing';
  sizes: string[];
  measurements: Record<string, Record<string, number>>;
};

export type ShoeChart = {
  kind: 'shoes';
  sizes: string[];
  /** Foot length in cm, keyed by EU size. */
  footLength: Record<string, number>;
};

const MEN_TOPS: ClothingChart = {
  kind: 'clothing',
  sizes: ['S', 'M', 'L', 'XL', 'XXL'],
  measurements: {
    chest: { S: 96, M: 102, L: 108, XL: 114, XXL: 120 },
    waist: { S: 80, M: 86, L: 92, XL: 98, XXL: 104 },
    hips: { S: 100, M: 106, L: 112, XL: 118, XXL: 124 },
  },
};

const WOMEN_TOPS: ClothingChart = {
  kind: 'clothing',
  sizes: ['XS', 'S', 'M', 'L', 'XL'],
  measurements: {
    chest: { XS: 82, S: 86, M: 90, L: 96, XL: 102 },
    waist: { XS: 64, S: 68, M: 72, L: 78, XL: 84 },
    hips: { XS: 88, S: 92, M: 96, L: 102, XL: 108 },
  },
};

const MEN_BOTTOMS: ClothingChart = {
  kind: 'clothing',
  sizes: ['S', 'M', 'L', 'XL', 'XXL'],
  measurements: {
    waist: { S: 76, M: 82, L: 88, XL: 94, XXL: 100 },
    hips: { S: 96, M: 102, L: 108, XL: 114, XXL: 120 },
    inseam: { S: 78, M: 79, L: 80, XL: 81, XXL: 82 },
  },
};

const WOMEN_BOTTOMS: ClothingChart = {
  kind: 'clothing',
  sizes: ['XS', 'S', 'M', 'L', 'XL'],
  measurements: {
    waist: { XS: 62, S: 66, M: 70, L: 76, XL: 82 },
    hips: { XS: 88, S: 92, M: 96, L: 102, XL: 108 },
    inseam: { XS: 74, S: 75, M: 76, L: 77, XL: 78 },
  },
};

/** Catalog kids labels are 4Y / 6Y / 8Y / 10Y — not the old 3-4Y bands. */
const KIDS: ClothingChart = {
  kind: 'clothing',
  sizes: ['4Y', '6Y', '8Y', '10Y'],
  measurements: {
    chest: { '4Y': 56, '6Y': 60, '8Y': 66, '10Y': 72 },
    waist: { '4Y': 52, '6Y': 54, '8Y': 56, '10Y': 60 },
    length: { '4Y': 40, '6Y': 46, '8Y': 52, '10Y': 58 },
  },
};

const SHOES: ShoeChart = {
  kind: 'shoes',
  sizes: ['28', '30', '32', '34', '36', '37', '38', '39', '40', '41', '42', '43', '44', '45'],
  footLength: {
    '28': 17.5,
    '30': 18.7,
    '32': 20.0,
    '34': 21.3,
    '36': 22.5,
    '37': 23.0,
    '38': 24.0,
    '39': 24.5,
    '40': 25.5,
    '41': 26.0,
    '42': 27.0,
    '43': 27.5,
    '44': 28.5,
    '45': 29.0,
  },
};

export const SIZE_CHART_TABS: SizeChartKind[] = ['men', 'women', 'kids', 'bottoms', 'shoes'];

export function clothingChartFor(kind: Exclude<SizeChartKind, 'shoes'>): ClothingChart {
  if (kind === 'women') return WOMEN_TOPS;
  if (kind === 'kids') return KIDS;
  if (kind === 'bottoms') return MEN_BOTTOMS;
  return MEN_TOPS;
}

export function bottomsChartFor(gender: 'men' | 'women'): ClothingChart {
  return gender === 'women' ? WOMEN_BOTTOMS : MEN_BOTTOMS;
}

export function shoeChart(): ShoeChart {
  return SHOES;
}

const BOTTOM_SLOTS = new Set(['trousers']);

export function resolveSizeChartKind(opts: {
  categorySlug?: string;
  gender?: string | null;
  outfitSlot?: string | null;
  sizes?: string[];
}): SizeChartKind {
  const sizes = opts.sizes ?? [];
  const numeric = sizes.length > 0 && sizes.every((s) => /^\d+$/.test(s));
  if (opts.categorySlug === 'shoes' || numeric) return 'shoes';
  if (opts.categorySlug === 'kids' || opts.gender === 'kids') return 'kids';
  if (opts.outfitSlot && BOTTOM_SLOTS.has(opts.outfitSlot)) return 'bottoms';
  if (opts.categorySlug === 'women' || opts.gender === 'women') return 'women';
  return 'men';
}
