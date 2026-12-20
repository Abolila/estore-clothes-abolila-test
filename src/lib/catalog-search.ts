/**
 * Database-side catalog search with Arabic normalization variants.
 * Avoids loading the full product table into memory.
 */
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { publishedProductWhere } from "@/lib/product-queries";
import { normalizeArabic } from "@/lib/utils";
import { serializeProduct } from "@/lib/product-filters";

export type CatalogSearchFilters = {
  q: string;
  locale: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  size?: string;
  color?: string;
  page?: number;
  perPage?: number;
};

function arabicVariants(term: string): string[] {
  const raw = term.trim();
  if (!raw) return [];
  const normalized = normalizeArabic(raw);
  const variants = new Set<string>([raw, raw.toLowerCase(), normalized]);
  // Common alef / taa-marbuta spellings so DB contains() still hits stored names.
  if (normalized.includes("ا")) {
    variants.add(normalized.replace(/ا/g, "أ"));
    variants.add(normalized.replace(/ا/g, "إ"));
    variants.add(normalized.replace(/ا/g, "آ"));
  }
  if (normalized.includes("ه")) variants.add(normalized.replace(/ه/g, "ة"));
  if (normalized.includes("ي")) variants.add(normalized.replace(/ي/g, "ى"));
  return [...variants].filter(Boolean);
}

function textMatch(term: string): Prisma.ProductWhereInput {
  const variants = arabicVariants(term);
  const clauses: Prisma.ProductWhereInput[] = [];
  for (const v of variants) {
    clauses.push(
      {
        translations: {
          some: {
            OR: [
              { name: { contains: v, mode: "insensitive" } },
              { description: { contains: v, mode: "insensitive" } },
            ],
          },
        },
      },
      {
        category: {
          translations: { some: { name: { contains: v, mode: "insensitive" } } },
        },
      },
      { slug: { contains: v, mode: "insensitive" } },
      { styleTags: { contains: v, mode: "insensitive" } },
      { occasionTags: { contains: v, mode: "insensitive" } },
      { variants: { some: { sku: { contains: v, mode: "insensitive" } } } },
    );
  }
  return { OR: clauses };
}

export function buildSearchWhere(filters: CatalogSearchFilters): Prisma.ProductWhereInput {
  const and: Prisma.ProductWhereInput[] = [{ ...publishedProductWhere }];
  if (filters.q.trim()) and.push(textMatch(filters.q));
  if (filters.category && filters.category !== "all") {
    and.push({ category: { slug: filters.category } });
  }
  if (filters.minPrice != null || filters.maxPrice != null) {
    and.push({
      price: {
        ...(filters.minPrice != null ? { gte: filters.minPrice } : {}),
        ...(filters.maxPrice != null ? { lte: filters.maxPrice } : {}),
      },
    });
  }
  const sizes = (filters.size ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const colors = (filters.color ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  if (sizes.length || colors.length) {
    and.push({
      variants: {
        some: {
          ...(sizes.length ? { size: { in: sizes } } : {}),
          ...(colors.length ? { color: { in: colors } } : {}),
        },
      },
    });
  }
  return { AND: and };
}

export async function searchCatalog(filters: CatalogSearchFilters) {
  const page = Math.max(1, filters.page ?? 1);
  const perPage = filters.perPage ?? 12;
  const where = buildSearchWhere(filters);
  const [rows, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: {
        translations: { where: { locale: filters.locale } },
        images: { orderBy: { position: "asc" }, take: 2 },
        variants: true,
        category: { include: { translations: { where: { locale: filters.locale } } } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    prisma.product.count({ where }),
  ]);

  return {
    products: rows.map((p) => serializeProduct(p)),
    total,
    page,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  };
}

export async function loadFilterFacets(locale: string) {
  const [categories, variantRows, priceAgg] = await Promise.all([
    prisma.category.findMany({
      where: { parentId: null },
      include: {
        translations: { where: { locale } },
        _count: { select: { products: true } },
      },
    }),
    prisma.productVariant.findMany({
      where: { product: publishedProductWhere },
      select: { size: true, color: true, colorHex: true },
    }),
    prisma.product.aggregate({
      where: publishedProductWhere,
      _min: { price: true },
      _max: { price: true },
    }),
  ]);

  const sizes = Array.from(
    new Set(variantRows.map((v) => v.size).filter((s): s is string => Boolean(s))),
  );
  const colorMap = new Map<string, string>();
  for (const v of variantRows) {
    if (v.color && v.colorHex) colorMap.set(v.color, v.colorHex);
  }

  return {
    categories: categories.map((c) => ({
      slug: c.slug,
      name: c.translations[0]?.name || c.slug,
      count: c._count.products,
    })),
    sizes,
    colors: Array.from(colorMap.entries()).map(([name, hex]) => ({ name, hex })),
    priceRange: {
      min: priceAgg._min.price != null ? Number(priceAgg._min.price) : 0,
      max: priceAgg._max.price != null ? Number(priceAgg._max.price) : 1000,
    },
  };
}
