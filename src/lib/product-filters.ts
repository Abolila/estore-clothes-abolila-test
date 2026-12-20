/**
 * Shared storefront / API product filter + sort helpers.
 * Filters AND across groups, OR within a multi-value group.
 */
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { publishedProductWhere } from "@/lib/product-queries";
import { normalizeArabic } from "@/lib/utils";

const csv = (v: string | null | undefined) =>
  (v ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

export const productListQuerySchema = z.object({
  locale: z.string().min(2).max(5).default("ar"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
  category: z.string().optional(),
  gender: z.string().optional(),
  size: z.string().optional(),
  color: z.string().optional(),
  style: z.string().optional(),
  material: z.string().optional(),
  fit: z.string().optional(),
  season: z.string().optional(),
  minPrice: z.coerce.number().optional(),
  maxPrice: z.coerce.number().optional(),
  onSale: z
    .union([z.literal("true"), z.literal("false"), z.literal("1"), z.literal("0")])
    .optional()
    .transform((v) => v === "true" || v === "1"),
  inStock: z
    .union([z.literal("true"), z.literal("false"), z.literal("1"), z.literal("0")])
    .optional()
    .transform((v) => v === "true" || v === "1"),
  search: z.string().optional(),
  sort: z
    .enum(["newest", "price-asc", "price-desc", "best-sellers", "popular"])
    .optional()
    .default("newest"),
  ids: z.string().optional(),
});

export type ProductListQuery = z.infer<typeof productListQuerySchema>;

export function parseProductListSearchParams(
  input: URLSearchParams | Record<string, string | string[] | undefined>,
): ProductListQuery {
  const asRecord =
    input instanceof URLSearchParams
      ? Object.fromEntries(input.entries())
      : Object.fromEntries(
          Object.entries(input).map(([k, v]) => [
            k,
            Array.isArray(v) ? v[0] : v,
          ]),
        );
  return productListQuerySchema.parse(asRecord);
}

function attrSome(fieldKey: string, values: string[]): Prisma.ProductWhereInput {
  if (values.length === 0) return {};
  return {
    attributeValues: {
      some: {
        fieldKey,
        value: { in: values, mode: "insensitive" },
      },
    },
  };
}

export function buildProductWhere(
  q: ProductListQuery,
  opts?: { categorySlug?: string },
): Prisma.ProductWhereInput {
  const and: Prisma.ProductWhereInput[] = [{ ...publishedProductWhere }];

  const category = opts?.categorySlug ?? q.category;
  if (category && category !== "all") {
    and.push({ category: { slug: category } });
  }

  if (q.gender) {
    const genders = csv(q.gender);
    and.push({ gender: { in: genders } });
  }

  if (q.minPrice != null || q.maxPrice != null) {
    and.push({
      price: {
        ...(q.minPrice != null ? { gte: q.minPrice } : {}),
        ...(q.maxPrice != null ? { lte: q.maxPrice } : {}),
      },
    });
  }

  if (q.onSale) {
    and.push({ comparePrice: { not: null } });
  }

  const sizes = csv(q.size);
  const colors = csv(q.color);
  if (sizes.length || colors.length || q.inStock) {
    and.push({
      variants: {
        some: {
          ...(sizes.length ? { size: { in: sizes } } : {}),
          ...(colors.length ? { color: { in: colors } } : {}),
          ...(q.inStock ? { stock: { gt: 0 } } : {}),
        },
      },
    });
  }

  for (const [key, raw] of [
    ["style", q.style],
    ["material", q.material],
    ["fit", q.fit],
    ["season", q.season],
  ] as const) {
    const values = csv(raw);
    if (values.length) and.push(attrSome(key, values));
  }

  if (q.search?.trim()) {
    const term = q.search.trim();
    const variants = Array.from(new Set([term, term.toLowerCase(), normalizeArabic(term)]));
    and.push({
      OR: variants.flatMap((value) => [
        {
          translations: {
            some: {
              OR: [
                { name: { contains: value, mode: "insensitive" } },
                { description: { contains: value, mode: "insensitive" } },
              ],
            },
          },
        },
        { variants: { some: { sku: { contains: value, mode: "insensitive" } } } },
        { styleTags: { contains: value, mode: "insensitive" } },
        { occasionTags: { contains: value, mode: "insensitive" } },
        { slug: { contains: value, mode: "insensitive" } },
        {
          category: {
            translations: { some: { name: { contains: value, mode: "insensitive" } } },
          },
        },
      ]),
    });
  }

  if (q.ids) {
    const ids = csv(q.ids);
    if (ids.length) and.push({ id: { in: ids } });
  }

  return and.length === 1 ? and[0] : { AND: and };
}

export function buildProductOrderBy(
  sort: ProductListQuery["sort"],
): Prisma.ProductOrderByWithRelationInput {
  switch (sort) {
    case "price-asc":
      return { price: "asc" };
    case "price-desc":
      return { price: "desc" };
    case "best-sellers":
    case "popular":
      return { featured: "desc" };
    case "newest":
    default:
      return { createdAt: "desc" };
  }
}

export function serializeProduct<T extends { price: unknown; comparePrice?: unknown | null }>(
  p: T,
): Omit<T, "price" | "comparePrice"> & { price: number; comparePrice: number | null } {
  return {
    ...p,
    price: Number(p.price),
    comparePrice: p.comparePrice != null ? Number(p.comparePrice) : null,
  };
}
