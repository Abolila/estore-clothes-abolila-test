import { pairHarmonyScore } from '@/lib/colorHarmony';
import { OUTFIT_SLOTS, type OutfitGender, type OutfitSlot } from '@/lib/outfit';

export type CompleteLookVariant = {
  id: string;
  size: string | null;
  color: string | null;
  colorHex: string | null;
  stock: number;
};

export type CompleteLookItem = {
  id: string;
  slug: string;
  name: string;
  price: number;
  image: string;
  outfitSlot: OutfitSlot;
  colorHex: string;
  variant: CompleteLookVariant;
};

function parseSlot(slot: string | null | undefined): OutfitSlot | null {
  if (!slot || !OUTFIT_SLOTS.includes(slot as OutfitSlot)) return null;
  return slot as OutfitSlot;
}

export function companionSlots(
  slot: OutfitSlot,
  gender: string | null | undefined,
): OutfitSlot[] {
  const g: OutfitGender = gender === 'women' || gender === 'kids' ? gender : 'men';
  if (g === 'kids') {
    if (slot === 'shirt') return ['trousers', 'shoes'];
    if (slot === 'trousers') return ['shirt', 'shoes'];
    if (slot === 'shoes' || slot === 'boots') return ['shirt', 'trousers'];
    return ['shirt', 'trousers', 'shoes'].filter((s) => s !== slot) as OutfitSlot[];
  }
  if (g === 'women') {
    if (slot === 'blouse') return ['trousers', 'jacket', 'shoes'];
    if (slot === 'trousers') return ['blouse', 'jacket', 'shoes'];
    if (slot === 'jacket') return ['blouse', 'trousers', 'shoes'];
    if (slot === 'shoes' || slot === 'boots') return ['blouse', 'trousers'];
    return ['blouse', 'trousers', 'shoes'].filter((s) => s !== slot) as OutfitSlot[];
  }
  if (slot === 'shirt') return ['trousers', 'jacket', 'shoes'];
  if (slot === 'trousers') return ['shirt', 'jacket', 'shoes'];
  if (slot === 'jacket') return ['shirt', 'trousers', 'shoes'];
  if (slot === 'shoes' || slot === 'boots') return ['shirt', 'trousers'];
  if (slot === 'belt') return ['shirt', 'trousers', 'shoes'];
  return ['shirt', 'trousers', 'shoes'].filter((s) => s !== slot) as OutfitSlot[];
}

type CatalogRow = {
  id: string;
  slug: string;
  price: number;
  gender: string | null;
  outfitSlot: string | null;
  translations: { name: string }[];
  images: { url: string }[];
  variants: CompleteLookVariant[];
};

export function pickCompleteLook(
  current: {
    id: string;
    outfitSlot: string | null;
    gender: string | null;
    colorHex: string;
  },
  catalog: CatalogRow[],
): CompleteLookItem[] {
  const slot = parseSlot(current.outfitSlot);
  if (!slot) return [];

  const wanted = companionSlots(slot, current.gender);
  const genderOk = (g: string | null) =>
    !current.gender ||
    current.gender === 'unisex' ||
    !g ||
    g === 'unisex' ||
    g === current.gender;

  const picked: CompleteLookItem[] = [];
  for (const nextSlot of wanted) {
    const candidates = catalog
      .filter((p) => p.id !== current.id && parseSlot(p.outfitSlot) === nextSlot && genderOk(p.gender))
      .map((p) => {
        const variant = p.variants.find((v) => v.stock > 0 && v.id);
        if (!variant) return null;
        const hex = variant.colorHex || '#808080';
        return {
          item: {
            id: p.id,
            slug: p.slug,
            name: p.translations[0]?.name || p.slug,
            price: p.price,
            image: p.images[0]?.url || '',
            outfitSlot: nextSlot,
            colorHex: hex,
            variant,
          } satisfies CompleteLookItem,
          score: pairHarmonyScore(current.colorHex, hex),
        };
      })
      .filter((row): row is NonNullable<typeof row> => row !== null)
      .sort((a, b) => b.score - a.score);

    if (candidates[0]) picked.push(candidates[0].item);
  }
  return picked;
}
