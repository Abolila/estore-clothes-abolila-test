/**
 * GET /api/products/[id] - Get product details
 * PATCH /api/products/[id] - Update product
 * DELETE /api/products/[id] - Delete product
 */
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/api-auth";
import { serializeProduct } from "@/lib/product-filters";

type RouteCtx = { params: Promise<{ id: string }> };

const patchSchema = z.object({
  price: z.number().min(0).optional(),
  comparePrice: z.number().min(0).nullable().optional(),
  categoryId: z.string().nullable().optional(),
  status: z.enum(["ACTIVE", "DRAFT", "ARCHIVED"]).optional(),
  featured: z.boolean().optional(),
  gender: z.string().nullable().optional(),
  outfitSlot: z.string().nullable().optional(),
  style: z.string().optional(),
  material: z.string().optional(),
  fit: z.string().optional(),
  season: z.string().optional(),
  nameEn: z.string().optional(),
  nameAr: z.string().optional(),
  nameHe: z.string().optional(),
  descriptionEn: z.string().optional(),
  descriptionAr: z.string().optional(),
  descriptionHe: z.string().optional(),
});

export async function GET(_request: NextRequest, context: RouteCtx) {
  try {
    const auth = await requirePermission("products.view");
    if (auth instanceof NextResponse) return auth;

    const product = await prisma.product.findUnique({
      where: { id: (await context.params).id },
      include: {
        category: true,
        images: { orderBy: { sortOrder: "asc" } },
        variants: { orderBy: { sku: "asc" } },
        translations: true,
        attributeValues: true,
      },
    });

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    return NextResponse.json({ product: serializeProduct(product) });
  } catch (error) {
    console.error("Product GET error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, context: RouteCtx) {
  try {
    const auth = await requirePermission("products.edit");
    if (auth instanceof NextResponse) return auth;
    const { user } = auth;
    const id = (await context.params).id;
    const data = patchSchema.parse(await request.json());

    const currentProduct = await prisma.product.findUnique({ where: { id } });
    if (!currentProduct) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const product = await prisma.product.update({
      where: { id },
      data: {
        ...(data.price !== undefined && { price: data.price }),
        ...(data.comparePrice !== undefined && { comparePrice: data.comparePrice }),
        ...(data.categoryId !== undefined && { categoryId: data.categoryId }),
        ...(data.status !== undefined && { status: data.status }),
        ...(data.featured !== undefined && { featured: data.featured }),
        ...(data.gender !== undefined && { gender: data.gender }),
        ...(data.outfitSlot !== undefined && { outfitSlot: data.outfitSlot }),
      },
      include: {
        category: true,
        images: { orderBy: { sortOrder: "asc" } },
        variants: true,
        translations: true,
        attributeValues: true,
      },
    });

    for (const loc of ["en", "ar", "he"] as const) {
      const nameKey = `name${loc[0].toUpperCase()}${loc.slice(1)}` as
        | "nameEn"
        | "nameAr"
        | "nameHe";
      const descKey = `description${loc[0].toUpperCase()}${loc.slice(1)}` as
        | "descriptionEn"
        | "descriptionAr"
        | "descriptionHe";
      const name = data[nameKey];
      const description = data[descKey];
      if (name === undefined && description === undefined) continue;
      const existing = await prisma.productTranslation.findUnique({
        where: { productId_locale: { productId: id, locale: loc } },
      });
      if (existing) {
        await prisma.productTranslation.update({
          where: { id: existing.id },
          data: {
            ...(name !== undefined ? { name } : {}),
            ...(description !== undefined ? { description } : {}),
          },
        });
      } else if (name) {
        await prisma.productTranslation.create({
          data: {
            productId: id,
            locale: loc,
            name,
            description: description ?? "",
          },
        });
      }
    }

    for (const key of ["style", "material", "fit", "season"] as const) {
      const value = data[key];
      if (!value) continue;
      await prisma.productAttributeValue.upsert({
        where: { productId_fieldKey: { productId: id, fieldKey: key } },
        update: { value },
        create: { productId: id, fieldKey: key, value },
      });
    }

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "UPDATE",
        entityType: "Product",
        entityId: product.id,
        changes: { before: { id: currentProduct.id }, after: { id: product.id } },
      },
    });

    const fresh = await prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        images: { orderBy: { sortOrder: "asc" } },
        variants: true,
        translations: true,
        attributeValues: true,
      },
    });

    return NextResponse.json({ product: serializeProduct(fresh!) });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: error.flatten() },
        { status: 400 },
      );
    }
    console.error("Product PATCH error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, context: RouteCtx) {
  try {
    const auth = await requirePermission("products.delete");
    if (auth instanceof NextResponse) return auth;
    const { user } = auth;
    const id = (await context.params).id;

    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    await prisma.product.delete({ where: { id } });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "DELETE",
        entityType: "Product",
        entityId: id,
        changes: { deleted: { slug: product.slug } },
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Product DELETE error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
