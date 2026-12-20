/**
 * Unit checks for 5s preview angle math. Run: pnpm exec tsx scripts/preview-unit.ts
 */
import {
  PREVIEW_MAX_PIECES,
  PREVIEW_MS,
  previewProgress,
  takePrimaryLookPieces,
  takePrimaryPreviewItems,
  wrapYaw,
  yawFromProgress,
  yawToFrameIndex,
} from "../src/lib/preview";

const failures: string[] = [];

function assert(name: string, cond: boolean) {
  if (!cond) failures.push(name);
}

assert("preview cap is 5s", PREVIEW_MS === 5000);
assert("wrap 360 -> 0", wrapYaw(360) === 0);
assert("wrap -90 -> 270", wrapYaw(-90) === 270);
assert("front frame of 3", yawToFrameIndex(0, 3) === 0);
assert("single frame stays 0", yawToFrameIndex(180, 1) === 0);
assert("progress at 5s is 1", previewProgress(5000) === 1);
assert("progress clamps", previewProgress(9000) === 1);
assert("half orbit yaw", Math.abs(yawFromProgress(0.5) - 180) < 0.001);
assert("max pieces is 5", PREVIEW_MAX_PIECES === 5);
assert(
  "cart preview keeps first five",
  takePrimaryPreviewItems(["a", "b", "c", "d", "e", "f", "g"]).join("") === "abcde",
);
assert(
  "look preview keeps five primary slots",
  takePrimaryLookPieces([
    { slot: "belt" },
    { slot: "boots" },
    { slot: "shoes" },
    { slot: "trousers" },
    { slot: "jacket" },
    { slot: "shirt" },
    { slot: "blouse" },
  ])
    .map((p) => p.slot)
    .join(",") === "blouse,shirt,jacket,trousers,shoes",
);

if (failures.length) {
  console.error("preview-unit FAIL", failures);
  process.exit(1);
}
console.log("preview-unit: all checks passed");
