import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/api-auth";
import {
  buildProductOrderBy,
  buildProductWhere,
  parseProductListSearchParams,
  serializeProduct,
} from "@/lib/product-filters";
import { productSchema } from "@/lib/validations";
import {
  createProductVariantsSchema,
  uniqueCreateVariants,
} from "@/lib/product-create-variants";
import { z } from "zod";

export async function GET(request: NextRequest) {
  try {
    const parsed = parseProductListSearchParams(request.nextUrl.searchParams);
    const where = buildProductWhere(parsed);
    const orderBy = buildProductOrderBy(parsed.sort);
    const skip = (parsed.page - 1) * parsed.limit;
    const ids = parsed.ids
      ? parsed.ids.split(",").map((id) => id.trim()).filter(Boolean)
      : [];

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          translations: true,
          images: { orderBy: { position: "asc" }, take: 2 },
          variants: true,
          category: {
            include: {
              translations: true,
            },
          },
          attributeValues: true,
        },
        skip: ids.length > 0 ? 0 : skip,
        take: ids.length > 0 ? ids.length : parsed.limit,
        orderBy,
      }),
      prisma.product.count({ where }),
    ]);

    return NextResponse.json({
      products: products.map((product) =>
        serializeProduct({
          ...product,
          translations: [...product.translations].sort(
            (a, b) =>
              Number(b.locale === parsed.locale) - Number(a.locale === parsed.locale),
          ),
          category: product.category
            ? {
                ...product.category,
                translations: [...product.category.translations].sort(
                  (a, b) =>
                    Number(b.locale === parsed.locale) -
                    Number(a.locale === parsed.locale),
                ),
              }
            : product.category,
        }),
      ),
      pagination: {
        page: parsed.page,
        limit: parsed.limit,
        total,
        totalPages: Math.ceil(total / parsed.limit),
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid query", details: error.flatten() },
        { status: 400 },
      );
    }
    console.error("Error fetching products:", error);
    return NextResponse.json(
      { error: "Failed to fetch products", products: [], pagination: { page: 1, limit: 12, total: 0, totalPages: 0 } },
      { status: 200 },
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = await requirePermission("products.create");
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await request.json();
    const parsed = productSchema.extend({
      style: z.string().optional(),
      material: z.string().optional(),
      fit: z.string().optional(),
      season: z.string().optional(),
      gender: z.string().optional(),
      featured: z.boolean().optional(),
      outfitSlot: z.string().optional(),
      variants: createProductVariantsSchema,
    }).parse({
      ...body,
      price: typeof body.price === "string" ? Number(body.price) : body.price,
      variants: Array.isArray(body.variants)
        ? body.variants.map((variant: { stock?: unknown }) => ({
            ...variant,
            stock:
              typeof variant?.stock === "string"
                ? Number(variant.stock)
                : variant?.stock,
          }))
        : body.variants,
    });

    const slug =
      parsed.slug ||
      (parsed.nameEn || "product")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

    const attrs = [
      ["style", body.style],
      ["material", body.material],
      ["fit", body.fit],
      ["season", body.season],
    ].filter(([, v]) => typeof v === "string" && v.length > 0) as [string, string][];

    let variantRows;
    try {
      variantRows = uniqueCreateVariants(slug, parsed.variants);
    } catch (error) {
      if (error instanceof Error && error.message === "DUPLICATE_VARIANT") {
        return NextResponse.json(
          { error: "Each size and color combination must be unique" },
          { status: 400 },
        );
      }
      throw error;
    }

    const existingSkus = await prisma.productVariant.findMany({
      where: { sku: { in: variantRows.map((row) => row.sku) } },
      select: { sku: true },
    });
    if (existingSkus.length > 0) {
      return NextResponse.json(
        { error: "A variant SKU already exists" },
        { status: 409 },
      );
    }

    const product = await prisma.product.create({
      data: {
        slug,
        price: parsed.price,
        comparePrice: parsed.compareAtPrice ?? null,
        categoryId: parsed.categoryId ?? null,
        status: parsed.status ?? "DRAFT",
        featured: body.featured ?? parsed.isFeatured ?? false,
        gender: body.gender ?? null,
        outfitSlot: body.outfitSlot ?? null,
        variants: {
          create: variantRows.map((variant) => ({
            sku: variant.sku,
            size: variant.size,
            color: variant.color,
            colorHex: variant.colorHex,
            stock: variant.stock,
          })),
        },
        translations: {
          create: [
            {
              locale: "en",
              name: parsed.nameEn,
              description: parsed.descriptionEn ?? "",
            },
            {
              locale: "ar",
              name: parsed.nameAr,
              description: parsed.descriptionAr ?? "",
            },
            {
              locale: "he",
              name: parsed.nameHe || parsed.nameEn,
              description: parsed.descriptionHe ?? "",
            },
          ],
        },
        attributeValues:
          attrs.length > 0
            ? { create: attrs.map(([fieldKey, value]) => ({ fieldKey, value })) }
            : undefined,
      },
      include: {
        translations: true,
        variants: true,
        attributeValues: true,
      },
    });

    return NextResponse.json(
      { product: serializeProduct(product) },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: error.flatten() },
        { status: 400 },
      );
    }
    console.error("Error creating product:", error);
    return NextResponse.json(
      { error: "Failed to create product" },
      { status: 500 },
    );
  }
}
