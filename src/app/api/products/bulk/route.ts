import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/api-auth";

const bulkPatchSchema = z.object({
  ids: z.array(z.string().min(1)).min(1),
  status: z.enum(["ACTIVE", "DRAFT", "ARCHIVED"]).optional(),
  price: z.number().min(0).optional(),
  priceDelta: z.number().optional(),
  pricePercent: z.number().optional(),
  categoryId: z.string().nullable().optional(),
  style: z.string().optional(),
  material: z.string().optional(),
  fit: z.string().optional(),
  season: z.string().optional(),
});

const bulkDeleteSchema = z.object({
  ids: z.array(z.string().min(1)).min(1),
});

export async function PATCH(request: NextRequest) {
  const auth = await requirePermission("products.edit");
  if (auth instanceof NextResponse) return auth;

  try {
    const body = bulkPatchSchema.parse(await request.json());
    const { ids, status, price, priceDelta, pricePercent, categoryId } = body;

    if (status) {
      await prisma.product.updateMany({
        where: { id: { in: ids } },
        data: { status },
      });
    }

    if (categoryId !== undefined) {
      await prisma.product.updateMany({
        where: { id: { in: ids } },
        data: { categoryId },
      });
    }

    if (price != null || priceDelta != null || pricePercent != null) {
      const products = await prisma.product.findMany({ where: { id: { in: ids } } });
      for (const p of products) {
        let next = Number(p.price);
        if (price != null) next = price;
        if (priceDelta != null) next = next + priceDelta;
        if (pricePercent != null) next = next * (1 + pricePercent / 100);
        await prisma.product.update({
          where: { id: p.id },
          data: { price: Math.round(next * 100) / 100 },
        });
      }
    }

    for (const key of ["style", "material", "fit", "season"] as const) {
      const value = body[key];
      if (!value) continue;
      for (const id of ids) {
        await prisma.productAttributeValue.upsert({
          where: { productId_fieldKey: { productId: id, fieldKey: key } },
          update: { value },
          create: { productId: id, fieldKey: key, value },
        });
      }
    }

    return NextResponse.json({ ok: true, updated: ids.length });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Validation failed", details: error.flatten() }, { status: 400 });
    }
    console.error("bulk patch products:", error);
    return NextResponse.json({ error: "Bulk update failed" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requirePermission("products.delete");
  if (auth instanceof NextResponse) return auth;

  try {
    const body = bulkDeleteSchema.parse(await request.json());
    await prisma.product.deleteMany({ where: { id: { in: body.ids } } });
    return NextResponse.json({ ok: true, deleted: body.ids.length });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Validation failed", details: error.flatten() }, { status: 400 });
    }
    console.error("bulk delete products:", error);
    return NextResponse.json({ error: "Bulk delete failed" }, { status: 500 });
  }
}
