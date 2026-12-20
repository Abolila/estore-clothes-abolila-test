import { readFile } from "node:fs/promises";
import { prisma } from "../prisma";
import { publishedProductWhere } from "../product-queries";
import { serializeProduct } from "../product-filters";
import {
  cosineSimilarity,
  embedImageBuffer,
  visualSearchModelId,
  visualSearchModelPresent,
} from "./clip";
import { VISUAL_SEARCH_TOP_K } from "./constants";
import { resolvePublicImagePath } from "./paths";

export async function visualEmbeddingCount(): Promise<number> {
  return prisma.productVisualEmbedding.count({
    where: { modelId: visualSearchModelId() },
  });
}

export async function indexCatalogEmbeddings(opts?: {
  force?: boolean;
}): Promise<{ indexed: number; skipped: number; missingFiles: number }> {
  if (!visualSearchModelPresent()) {
    throw new Error(
      "CLIP model missing. Run pnpm image-ai:models (setup only; never at query time).",
    );
  }

  const modelId = visualSearchModelId();
  const products = await prisma.product.findMany({
    where: publishedProductWhere,
    select: {
      id: true,
      images: { orderBy: { position: "asc" }, select: { url: true } },
    },
  });

  let indexed = 0;
  let skipped = 0;
  let missingFiles = 0;

  for (const product of products) {
    const urls = product.images.map((img) => img.url).filter(Boolean);
    if (!opts?.force) {
      const existing = await prisma.productVisualEmbedding.findMany({
        where: { productId: product.id, modelId },
        select: { imageUrl: true },
      });
      const have = new Set(existing.map((row) => row.imageUrl));
      if (urls.length > 0 && urls.every((url) => have.has(url))) {
        skipped += urls.length;
        continue;
      }
    }

    await prisma.productVisualEmbedding.deleteMany({
      where: { productId: product.id, modelId },
    });

    for (const url of urls) {
      const filePath = resolvePublicImagePath(url);
      if (!filePath) {
        missingFiles += 1;
        continue;
      }
      let buffer: Buffer;
      try {
        buffer = await readFile(filePath);
      } catch {
        missingFiles += 1;
        continue;
      }
      const vector = await embedImageBuffer(buffer);
      await prisma.productVisualEmbedding.create({
        data: {
          productId: product.id,
          imageUrl: url,
          modelId,
          dim: vector.length,
          vector,
        },
      });
      indexed += 1;
    }
  }

  return { indexed, skipped, missingFiles };
}

export async function ensureCatalogEmbeddings(): Promise<number> {
  const count = await visualEmbeddingCount();
  if (count > 0) return count;
  if (!visualSearchModelPresent()) return 0;
  await indexCatalogEmbeddings();
  return visualEmbeddingCount();
}

export async function searchSimilarProducts(opts: {
  query: number[];
  locale: string;
  limit?: number;
}) {
  await ensureCatalogEmbeddings();
  const modelId = visualSearchModelId();
  const rows = await prisma.productVisualEmbedding.findMany({
    where: { modelId, product: publishedProductWhere },
    select: { productId: true, vector: true },
  });

  const best = new Map<string, number>();
  for (const row of rows) {
    const score = cosineSimilarity(opts.query, row.vector);
    const prev = best.get(row.productId);
    if (prev == null || score > prev) best.set(row.productId, score);
  }

  const ranked = [...best.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, opts.limit ?? VISUAL_SEARCH_TOP_K);

  if (ranked.length === 0) {
    return { products: [], scores: {} as Record<string, number> };
  }

  const products = await prisma.product.findMany({
    where: { id: { in: ranked.map(([id]) => id) }, ...publishedProductWhere },
    include: {
      translations: { where: { locale: opts.locale } },
      images: { orderBy: { position: "asc" }, take: 2 },
      variants: true,
      category: { include: { translations: { where: { locale: opts.locale } } } },
    },
  });
  const byId = new Map(products.map((p) => [p.id, p]));
  const ordered = ranked
    .map(([id, score]) => {
      const product = byId.get(id);
      if (!product) return null;
      return { product: serializeProduct(product), score };
    })
    .filter((row): row is { product: ReturnType<typeof serializeProduct<(typeof products)[number]>>; score: number } => row != null);

  return {
    products: ordered.map((row) => row.product),
    scores: Object.fromEntries(ordered.map((row) => [row.product.id, row.score])),
  };
}
