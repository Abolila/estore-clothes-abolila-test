import { prisma } from "@/lib/prisma";
import { publishedProductWhere } from "@/lib/product-queries";

const COMPLETED = ["DELIVERED", "CONFIRMED", "PROCESSING", "PREPARING", "SHIPPED", "OUT_FOR_DELIVERY"] as const;

export async function loadBestSellers(locale: string, take = 8) {
  const grouped = await prisma.orderItem.groupBy({
    by: ["productVariantId"],
    where: {
      order: { status: { in: [...COMPLETED] } },
    },
    _sum: { quantity: true },
    orderBy: { _sum: { quantity: "desc" } },
    take: 40,
  });

  if (grouped.length === 0) {
    return { source: "none" as const, products: [] };
  }

  const variants = await prisma.productVariant.findMany({
    where: { id: { in: grouped.map((g) => g.productVariantId) } },
    select: { id: true, productId: true },
  });
  const qtyByProduct = new Map<string, number>();
  const variantToProduct = new Map(variants.map((v) => [v.id, v.productId]));
  for (const row of grouped) {
    const productId = variantToProduct.get(row.productVariantId);
    if (!productId) continue;
    qtyByProduct.set(productId, (qtyByProduct.get(productId) ?? 0) + (row._sum.quantity ?? 0));
  }
  const rankedIds = [...qtyByProduct.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => id)
    .slice(0, take);

  if (rankedIds.length === 0) return { source: "none" as const, products: [] };

  const rows = await prisma.product.findMany({
    where: { ...publishedProductWhere, id: { in: rankedIds } },
    include: {
      translations: { where: { locale } },
      images: { orderBy: { position: "asc" }, take: 2 },
      variants: true,
    },
  });
  const byId = new Map(rows.map((p) => [p.id, p]));
  const products = rankedIds
    .map((id) => byId.get(id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .map((p) => ({
      ...p,
      price: Number(p.price),
      comparePrice: p.comparePrice != null ? Number(p.comparePrice) : null,
    }));

  return { source: "orders" as const, products };
}

export async function loadNewArrivals(locale: string, take = 8) {
  const rows = await prisma.product.findMany({
    where: publishedProductWhere,
    include: {
      translations: { where: { locale } },
      images: { orderBy: { position: "asc" }, take: 2 },
      variants: true,
    },
    orderBy: { createdAt: "desc" },
    take,
  });
  return rows.map((p) => ({
    ...p,
    price: Number(p.price),
    comparePrice: p.comparePrice != null ? Number(p.comparePrice) : null,
  }));
}
