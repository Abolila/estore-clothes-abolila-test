import assert from "node:assert/strict";
import { cosineSimilarity } from "../src/lib/visual-search/clip";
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

console.log("visual-search-unit: ok");
