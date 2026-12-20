/**
 * Seed CLIP embeddings for catalog product images.
 * Downloads the ONNX only if missing (setup), then embeds locally.
 */
import { spawnSync } from "node:child_process";
import { prisma } from "../src/lib/prisma";
import { visualSearchModelPresent } from "../src/lib/visual-search/clip";
import { indexCatalogEmbeddings } from "../src/lib/visual-search/index-catalog";

function ensureModel(): boolean {
  if (visualSearchModelPresent()) return true;
  const result = spawnSync(process.execPath, ["scripts/ensure-visual-search-model.mjs"], {
    stdio: "inherit",
    cwd: process.cwd(),
    env: process.env,
  });
  return result.status === 0 && visualSearchModelPresent();
}

async function main() {
  if (!ensureModel()) {
    console.warn("visual-search seed: CLIP model unavailable — photo search stays offline until pnpm image-ai:models");
    return;
  }
  const force = process.argv.includes("--force");
  const result = await indexCatalogEmbeddings({ force });
  console.log(
    `✓ visual embeddings indexed=${result.indexed} skipped=${result.skipped} missingFiles=${result.missingFiles}`,
  );
}

main()
  .catch((err) => {
    console.error("visual-search seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
