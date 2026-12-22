import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { publishedProductWhere } from "@/lib/product-queries";

/**
 * GET /api/products/slug/[slug]
 *
 * Fetch a single product by slug with all details.
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await context.params;
    const { searchParams } = new URL(request.url);
    const locale = searchParams.get("locale") || "en";

    const product = await prisma.product.findFirst({
      where: { slug, ...publishedProductWhere },
      include: {
        translations: { where: { locale } },
        images: { orderBy: { position: "asc" } },
        variants: true,
        category: {
          include: {
            translations: { where: { locale } },
          },
        },
      },
    });

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const translation = product.translations[0];
    const categoryTranslation = product.category?.translations[0];

    const totalStock = product.variants.reduce((sum, v) => sum + v.stock, 0);

    return NextResponse.json({
      id: product.id,
      slug: product.slug,
      name: translation?.name || product.slug,
      description: translation?.description || "",
      price: Number(product.price),
      comparePrice: product.comparePrice != null ? Number(product.comparePrice) : null,
      images: product.images,
      variants: product.variants,
      category: product.category
        ? {
            slug: product.category.slug,
            name: categoryTranslation?.name || product.category.slug,
          }
        : null,
      totalStock,
      featured: product.featured,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
    });
  } catch (error) {
    console.error("Product API error:", error);
    return NextResponse.json({ error: "Failed to fetch product" }, { status: 500 });
  }
}