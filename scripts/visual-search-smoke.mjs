/**
 * Live photo-search smoke: upload a catalog JPEG and expect similar products.
 * Requires pnpm start on :3000, seeded DB, and local CLIP weights.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const base = process.env.BASE_URL || process.env.TEST_BASE_URL || "http://127.0.0.1:3000";
const photo = resolve("public/images/products/real/tshirt-1.jpg");

async function main() {
  const statusRes = await fetch(`${base}/api/search/visual`);
  if (!statusRes.ok) {
    throw new Error(`GET /api/search/visual HTTP ${statusRes.status}`);
  }
  const status = await statusRes.json();
  if (!status.modelPresent) {
    throw new Error("CLIP model not present for visual search smoke");
  }

  const buf = readFileSync(photo);
  const form = new FormData();
  form.append("file", new Blob([buf], { type: "image/jpeg" }), "tshirt-1.jpg");
  form.append("locale", "en");

  const res = await fetch(`${base}/api/search/visual`, { method: "POST", body: form });
  const body = await res.json();
  if (!res.ok) {
    throw new Error(`POST /api/search/visual HTTP ${res.status}: ${body.error || ""}`);
  }
  if (!Array.isArray(body.products) || body.products.length < 1) {
    throw new Error("visual search returned no products");
  }
  const top = body.products[0];
  if (!top?.slug || !top?.id) {
    throw new Error("visual search product missing id/slug");
  }
  if (!String(top.slug).includes("tshirt")) {
    throw new Error(`t-shirt photo ranked ${top.slug} first; expected a t-shirt product`);
  }
  console.log(
    `visual-search-smoke: ok top=${top.slug} results=${body.products.length} embeddings=${status.embeddingCount}`,
  );
}

main().catch((err) => {
  console.error("visual-search-smoke failed:", err?.message || err);
  process.exit(1);
});
