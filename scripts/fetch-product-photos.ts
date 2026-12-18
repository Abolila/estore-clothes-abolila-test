/**
 * Download Unsplash royalty-free product/lookbook JPGs into public/images.
 * Run: pnpm images:photos
 */
import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import {
  LOOKBOOK_PHOTO_IDS,
  SHAPE_PHOTO_IDS,
  unsplashUrl,
} from "../src/config/product-photos";
import type { ShapeKey } from "../src/config/store.config";

const outProducts = join("public", "images", "products", "real");
const outLookbook = join("public", "images", "lookbook", "real");
mkdirSync(outProducts, { recursive: true });
mkdirSync(outLookbook, { recursive: true });

async function download(url: string, dest: string): Promise<void> {
  if (existsSync(dest)) {
    console.log(`  skip ${dest}`);
    return;
  }
  const res = await fetch(url, {
    headers: { "User-Agent": "AboLilaStore/1.0 (demo catalog seed)" },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 1000) throw new Error(`Too small (${buf.length}B): ${url}`);
  writeFileSync(dest, buf);
  console.log(`  ✓ ${dest} (${Math.round(buf.length / 1024)}KB)`);
}

async function main() {
  console.log("Downloading product photos…");
  for (const [shape, ids] of Object.entries(SHAPE_PHOTO_IDS) as [ShapeKey, string[]][]) {
    for (let i = 0; i < ids.length; i++) {
      const dest = join(outProducts, `${shape}-${i + 1}.jpg`);
      await download(unsplashUrl(ids[i]), dest);
    }
  }
  console.log("Downloading lookbook photos…");
  for (const [style, id] of Object.entries(LOOKBOOK_PHOTO_IDS)) {
    const dest = join(outLookbook, `${style}.jpg`);
    await download(unsplashUrl(id), dest);
  }
  console.log("Done.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
