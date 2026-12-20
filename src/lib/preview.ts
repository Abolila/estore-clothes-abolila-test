/** Shared helpers for 5-second local look / cart / product previews. */

export const PREVIEW_MS = 5000;
export const PREVIEW_FPS = 12;
export const PREVIEW_MAX_PIECES = 5;

/** Outfit slots treated as the primary look, in display order. */
export const PRIMARY_LOOK_SLOTS = [
  "blouse",
  "shirt",
  "jacket",
  "trousers",
  "shoes",
  "boots",
  "belt",
] as const;

export function takePrimaryPreviewItems<T>(items: T[], limit = PREVIEW_MAX_PIECES): T[] {
  return items.slice(0, Math.max(0, limit));
}

export function takePrimaryLookPieces<T extends { slot?: string; outfitSlot?: string }>(
  items: T[],
  limit = PREVIEW_MAX_PIECES,
): T[] {
  const slotOf = (item: T) => item.slot || item.outfitSlot || "";
  const ranked = [...items].sort((a, b) => {
    const ai = PRIMARY_LOOK_SLOTS.indexOf(slotOf(a) as (typeof PRIMARY_LOOK_SLOTS)[number]);
    const bi = PRIMARY_LOOK_SLOTS.indexOf(slotOf(b) as (typeof PRIMARY_LOOK_SLOTS)[number]);
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
  });
  const seen = new Set<string>();
  const unique: T[] = [];
  for (const item of ranked) {
    const key = slotOf(item) || JSON.stringify(item);
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(item);
    if (unique.length >= limit) break;
  }
  return unique;
}

export type AngleId = "front" | "threeQuarter" | "side" | "back";

export const ANGLE_PRESETS: { id: AngleId; yaw: number }[] = [
  { id: "front", yaw: 0 },
  { id: "threeQuarter", yaw: 45 },
  { id: "side", yaw: 90 },
  { id: "back", yaw: 180 },
];

export function wrapYaw(deg: number): number {
  const wrapped = deg % 360;
  return wrapped < 0 ? wrapped + 360 : wrapped;
}

/** Map orbit yaw (0 = front) onto a photo index. */
export function yawToFrameIndex(yawDeg: number, frameCount: number): number {
  if (frameCount <= 1) return 0;
  const t = wrapYaw(yawDeg) / 360;
  return Math.min(frameCount - 1, Math.round(t * frameCount) % frameCount);
}

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function previewProgress(elapsedMs: number, durationMs = PREVIEW_MS): number {
  if (durationMs <= 0) return 1;
  return Math.min(1, Math.max(0, elapsedMs / durationMs));
}

export function yawFromProgress(progress: number): number {
  return wrapYaw(progress * 360);
}
