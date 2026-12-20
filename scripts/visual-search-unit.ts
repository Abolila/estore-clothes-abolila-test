import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  cosineSimilarity,
  embedImageBuffer,
  visualSearchModelPresent,
} from "../src/lib/visual-search/clip";
import { resolvePublicImagePath } from "../src/lib/visual-search/paths";
import { sniffImageMime, validateVisualSearchImage } from "../src/lib/visual-search/validate-image";

assert.equal(cosineSimilarity([1, 0], [1, 0]), 1);
assert.ok(cosineSimilarity([1, 0], [0, 1]) < 0.01);

assert.equal(resolvePublicImagePath("/images/products/real/tshirt-1.jpg")?.endsWith("tshirt-1.jpg"), true);
assert.equal(resolvePublicImagePath("../etc/passwd"), null);
assert.equal(resolvePublicImagePath("/../etc/passwd"), null);
assert.equal(resolvePublicImagePath("https://evil.example/x.jpg"), null);

const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
assert.equal(sniffImageMime(jpeg), "image/jpeg");
assert.equal(validateVisualSearchImage(jpeg, "image/jpeg").ok, true);
assert.equal(validateVisualSearchImage(Buffer.from("not-an-image"), "image/jpeg").ok, false);

async function assertStableClipEmbeds() {
  if (!visualSearchModelPresent()) {
    throw new Error("CLIP model missing. Run pnpm visual-search:model before visual-search-unit.");
  }
  const photo = readFileSync("public/images/products/real/tshirt-1.jpg");
  const first = await embedImageBuffer(photo);
  assert.equal(first.length, 512);
  const second = await embedImageBuffer(photo);
  const repeat = cosineSimilarity(first, second);
  assert.ok(repeat > 0.999, `repeat CLIP cosine ${repeat} — embeddings must be stable`);

  const parallel = await Promise.all([
    embedImageBuffer(photo),
    embedImageBuffer(photo),
    embedImageBuffer(photo),
    embedImageBuffer(photo),
  ]);
  for (const vector of parallel) {
    const score = cosineSimilarity(first, vector);
    assert.ok(score > 0.999, `parallel CLIP cosine ${score} — session must serialize`);
  }
}

assertStableClipEmbeds()
  .then(() => {
    console.log("visual-search-unit: ok");
  })
  .catch((err) => {
    console.error("visual-search-unit failed:", err?.message || err);
    process.exit(1);
  });
