import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { normalizePhone } from "@/lib/utils";
import { checkRateLimit } from "@/lib/rate-limit";

const schema = z.object({
  orderNumber: z.string().min(3).max(40),
  phone: z.string().min(6).max(25),
  reason: z.string().min(3).max(1000),
});

/** Public: a customer asks to return an order (verified by order number + phone). */
export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!checkRateLimit(`returns:${ip}`, 10, 15 * 60 * 1000).allowed)
    return NextResponse.json({ error: "Too many attempts, try again later" }, { status: 429 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  const { orderNumber, reason } = parsed.data;
  const phone = normalizePhone(parsed.data.phone);
  if (!phone) return NextResponse.json({ error: "Invalid phone number" }, { status: 400 });

  const order = await prisma.order.findUnique({ where: { orderNumber } });
  // Same response for "not found" and "wrong phone" so order numbers cannot be probed.
  if (!order || normalizePhone(order.phone) !== phone)
    return NextResponse.json({ error: "Order not found for this phone number" }, { status: 404 });
  if (order.status !== "DELIVERED")
    return NextResponse.json({ error: "Only delivered orders can be returned" }, { status: 400 });
  if (await prisma.returnRequest.findFirst({ where: { orderId: order.id, status: { in: ["PENDING", "APPROVED"] } } }))
    return NextResponse.json({ error: "A return request already exists for this order" }, { status: 409 });

  const ret = await prisma.returnRequest.create({ data: { orderId: order.id, phone, reason } });
  return NextResponse.json({ id: ret.id, status: ret.status }, { status: 201 });
}
