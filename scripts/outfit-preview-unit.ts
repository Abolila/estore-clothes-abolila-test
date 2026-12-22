/**
 * Unit checks for the instant outfit preview. Run: pnpm exec tsx scripts/outfit-preview-unit.ts
 */
import {
  OUTFIT_PREVIEW_CLIP_MS,
  OUTFIT_PREVIEW_PANEL_LIMIT,
  isOutfitAnimationRequested,
  isOutfitPreviewEnabled,
  outfitPreviewClothingCount,
  outfitPreviewStatus,
  readOutfitPreviewPreference,
  selectOutfitPreviewPanels,
} from "../src/lib/outfit-preview";

const failures: string[] = [];

function assert(name: string, cond: boolean) {
  if (!cond) failures.push(name);
}

const look = [
  { id: "belt", slug: "belt", name: "Belt", image: "/belt.jpg", outfitSlot: "belt" },
  { id: "jacket", slug: "jacket", name: "Jacket", image: "/jacket.jpg", outfitSlot: "jacket" },
  { id: "shirt", slug: "shirt", name: "Shirt", image: "/shirt.jpg", outfitSlot: "shirt" },
  { id: "trousers", slug: "trousers", name: "Trousers", image: "/trousers.jpg", outfitSlot: "trousers" },
  { id: "shoes", slug: "shoes", name: "Shoes", image: "/shoes.jpg", outfitSlot: "shoes" },
];

const panels = selectOutfitPreviewPanels(look);
assert("clip stays about 3 seconds", OUTFIT_PREVIEW_CLIP_MS === 3000);
assert("panel limit is 3", OUTFIT_PREVIEW_PANEL_LIMIT === 3);
assert("panels are shirt, trousers, shoes", panels.map((p) => p.id).join(",") === "shirt,trousers,shoes");
assert("clothing count is panel count from catalog slots", outfitPreviewClothingCount(look) === 3);
assert(
  "missing image is skipped",
  selectOutfitPreviewPanels([
    { id: "shirt", slug: "shirt", name: "Shirt", outfitSlot: "shirt" },
    { id: "trousers", slug: "trousers", name: "Trousers", image: "/t.jpg", outfitSlot: "trousers" },
    { id: "shoes", slug: "shoes", name: "Shoes", image: "/s.jpg", outfitSlot: "shoes" },
  ])
    .map((p) => p.id)
    .join(",") === "trousers,shoes",
);
assert("preview enabled by default", isOutfitPreviewEnabled({}) === true);
assert("preview can be disabled", isOutfitPreviewEnabled({ OUTFIT_PREVIEW_ENABLED: "0" }) === false);
assert("animation is not requested by default", isOutfitAnimationRequested({}) === false);
assert("status keeps animation off", outfitPreviewStatus({ OUTFIT_PREVIEW_ANIMATION: "1" }).animation === false);
assert("clothing count needs no model", outfitPreviewStatus().clothingCountNeedsModel === false);
assert("shopper preference defaults on", readOutfitPreviewPreference(null) === true);
assert("shopper can hide preview", readOutfitPreviewPreference("0") === false);

if (failures.length) {
  console.error("outfit-preview-unit failed:\n- " + failures.join("\n- "));
  process.exit(1);
}
console.log("outfit-preview-unit: ok");
