/** Instant outfit preview helpers. Catalog photos only — no try-on model. */

export const OUTFIT_PREVIEW_CLIP_MS = 3000;
export const OUTFIT_PREVIEW_PANEL_LIMIT = 3;
export const OUTFIT_PREVIEW_STORAGE_KEY = "abolila.outfitPreview";

export const OUTFIT_PREVIEW_UPPER_SLOTS = ["shirt", "blouse", "jacket"] as const;
export const OUTFIT_PREVIEW_LOWER_SLOTS = ["trousers"] as const;
export const OUTFIT_PREVIEW_FEET_SLOTS = ["shoes", "boots"] as const;

export type OutfitPreviewPiece = {
  id: string;
  slug: string;
  name: string;
  image?: string;
  outfitSlot: string;
};

export type OutfitPreviewStatus = {
  instant: boolean;
  animation: boolean;
  clipMs: number;
  clothingCountNeedsModel: boolean;
  animationMissing: string[];
};

const ANIMATION_MISSING = [
  "No NVIDIA GPU on this host",
  "No local open-source walking try-on weights in apps/image-ai/models",
  "No separate local animation sidecar that can dress a person in the catalog garments",
] as const;

function firstInSlots<T extends OutfitPreviewPiece>(
  items: T[],
  slots: readonly string[],
): T | undefined {
  for (const slot of slots) {
    const match = items.find((item) => item.outfitSlot === slot && Boolean(item.image));
    if (match) return match;
  }
  return undefined;
}

/** Pick up to three catalog pieces for the instant product-panel preview. */
export function selectOutfitPreviewPanels<T extends OutfitPreviewPiece>(items: T[]): T[] {
  const chosen: T[] = [];
  const seen = new Set<string>();
  for (const piece of [
    firstInSlots(items, OUTFIT_PREVIEW_UPPER_SLOTS),
    firstInSlots(items, OUTFIT_PREVIEW_LOWER_SLOTS),
    firstInSlots(items, OUTFIT_PREVIEW_FEET_SLOTS),
  ]) {
    if (!piece || seen.has(piece.id)) continue;
    seen.add(piece.id);
    chosen.push(piece);
  }
  if (chosen.length >= 2) return chosen.slice(0, OUTFIT_PREVIEW_PANEL_LIMIT);
  for (const item of items) {
    if (!item.image || seen.has(item.id)) continue;
    seen.add(item.id);
    chosen.push(item);
    if (chosen.length >= OUTFIT_PREVIEW_PANEL_LIMIT) break;
  }
  return chosen;
}

export function outfitPreviewClothingCount<T extends OutfitPreviewPiece>(items: T[]): number {
  return selectOutfitPreviewPanels(items).length;
}

export function isOutfitPreviewEnabled(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return env.OUTFIT_PREVIEW_ENABLED !== "0";
}

/**
 * Person-clip animation stays off unless a later local generator is wired.
 * This flag alone never creates a clip and must not load heavy models into Next.js.
 */
export function isOutfitAnimationRequested(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return env.OUTFIT_PREVIEW_ANIMATION === "1";
}

export function outfitPreviewStatus(
  env: Record<string, string | undefined> = process.env,
): OutfitPreviewStatus {
  return {
    instant: isOutfitPreviewEnabled(env),
    animation: false,
    clipMs: OUTFIT_PREVIEW_CLIP_MS,
    clothingCountNeedsModel: false,
    animationMissing: [...ANIMATION_MISSING],
  };
}

export function readOutfitPreviewPreference(stored: string | null): boolean {
  return stored !== "0";
}
