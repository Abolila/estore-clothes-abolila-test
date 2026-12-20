import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { normalizePhone } from "@/lib/utils";
import { checkRateLimit } from "@/lib/rate-limit";

const schema = z.object({
  productId: z.string().min(1).max(40),
  size: z.string().min(1).max(20),
  color: z.string().min(1).max(40).optional(),
  phone: z.string().min(6).max(25),
  locale: z.enum(["ar", "en", "he"]).optional(),
});

/** Public: shopper leaves a phone number for a sold-out size. No SMS or email is sent. */
export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!checkRateLimit(`stock-alert:${ip}`, 8, 15 * 60 * 1000).allowed) {
    return NextResponse.json({ error: "Too many attempts, try again later" }, { status: 429 });
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Validation failed" }, { status: 400 });

  const phone = normalizePhone(parsed.data.phone);
  if (!phone) return NextResponse.json({ error: "Invalid phone number" }, { status: 400 });

  const product = await prisma.product.findUnique({
    where: { id: parsed.data.productId },
    include: { variants: true },
  });
  if (!product || product.status !== "ACTIVE") {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  const size = parsed.data.size;
  const color = parsed.data.color ?? null;
  const matching = product.variants.filter(
    (v) => v.size === size && (!color || v.color === color),
  );
  if (matching.length === 0) {
    return NextResponse.json({ error: "Size not found" }, { status: 400 });
  }
  if (matching.some((v) => v.stock > 0)) {
    return NextResponse.json({ error: "This size is available" }, { status: 409 });
  }

  const existing = await prisma.stockAlert.findFirst({
    where: { productId: product.id, size, phone, color, status: "OPEN" },
  });
  if (existing) {
    return NextResponse.json({ id: existing.id, status: existing.status, alreadyRegistered: true });
  }

  const alert = await prisma.stockAlert.create({
    data: {
      productId: product.id,
      size,
      color,
      phone,
      locale: parsed.data.locale ?? "ar",
    },
  });
  return NextResponse.json({ id: alert.id, status: alert.status }, { status: 201 });
}
