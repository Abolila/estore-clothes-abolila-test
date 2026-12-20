import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/api-auth";

/** Stock levels per variant. ?low=5 → only variants at or below 5 units. ?q= search sku/name */
export async function GET(request: NextRequest) {
  const auth = await requirePermission("inventory.view");
  if (auth instanceof NextResponse) return auth;
  const sp = request.nextUrl.searchParams;
  const low = sp.get("low") ? parseInt(sp.get("low")!, 10) : undefined;
  const q = sp.get("q")?.trim();
  const locale = sp.get("locale") || "en";
  const variants = await prisma.productVariant.findMany({
    where: {
      ...(low !== undefined && !Number.isNaN(low) ? { stock: { lte: low } } : {}),
      ...(q ? { OR: [{ sku: { contains: q, mode: "insensitive" } }, { product: { slug: { contains: q, mode: "insensitive" } } }, { product: { translations: { some: { name: { contains: q, mode: "insensitive" } } } } }] } : {}),
    },
    include: { product: { select: { slug: true, translations: { select: { locale: true, name: true } } } } },
    orderBy: [{ stock: "asc" }, { sku: "asc" }],
    take: 500,
  });
  return NextResponse.json({
    variants: variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      size: v.size,
      color: v.color,
      stock: v.stock,
      product:
        v.product.translations.find((t) => t.locale === locale)?.name ||
        v.product.translations.find((t) => t.locale === "en")?.name ||
        v.product.slug,
    })),
  });
}

const adjustSchema = z.object({
  variantId: z.string(),
  delta: z.number().int().refine((n) => n !== 0, "delta must not be 0"),
  reason: z.enum(["RESTOCK", "CORRECTION", "DAMAGED", "RETURN"]),
  note: z.string().max(300).optional(),
});

/** Adjust stock (+/-) and write a StockLog row. */
export async function POST(request: NextRequest) {
  const auth = await requirePermission("inventory.adjust");
  if (auth instanceof NextResponse) return auth;
  const parsed = adjustSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Validation failed", issues: parsed.error.issues }, { status: 400 });
  const { variantId, delta, reason, note } = parsed.data;
  const v = await prisma.productVariant.findUnique({ where: { id: variantId } });
  if (!v) return NextResponse.json({ error: "Variant not found" }, { status: 404 });
  if (v.stock + delta < 0) return NextResponse.json({ error: "Stock cannot go below 0" }, { status: 400 });
  const [updated] = await prisma.$transaction([
    prisma.productVariant.update({ where: { id: variantId }, data: { stock: { increment: delta } } }),
    prisma.stockLog.create({ data: { variantId, quantity: delta, reason, note, userId: auth.user.id } }),
  ]);
  return NextResponse.json({ variant: { id: updated.id, stock: updated.stock } });
}
