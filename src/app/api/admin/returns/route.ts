import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/api-auth";

export async function GET(request: NextRequest) {
  const auth = await requirePermission("orders.view");
  if (auth instanceof NextResponse) return auth;
  const status = request.nextUrl.searchParams.get("status") || undefined;
  const rows = await prisma.returnRequest.findMany({
    where: status ? { status } : undefined,
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { order: { select: { orderNumber: true, customerName: true, total: true } } },
  });
  return NextResponse.json({ returns: rows.map((r) => ({ ...r, order: { ...r.order, total: Number(r.order.total) } })) });
}

const patch = z.object({ id: z.string(), status: z.enum(["APPROVED", "REJECTED", "COMPLETED"]), resolution: z.string().max(500).optional() });

/** Approve / reject / complete. COMPLETED also marks the order RETURNED and restocks its items. */
export async function PATCH(request: NextRequest) {
  const auth = await requirePermission("orders.update");
  if (auth instanceof NextResponse) return auth;
  const parsed = patch.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  const { id, status, resolution } = parsed.data;
  const ret = await prisma.returnRequest.findUnique({ where: { id }, include: { order: { include: { items: true } } } });
  if (!ret) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (ret.status === "COMPLETED") return NextResponse.json({ error: "Already completed" }, { status: 409 });

  await prisma.$transaction(async (tx) => {
    await tx.returnRequest.update({ where: { id }, data: { status, resolution } });
    if (status === "COMPLETED") {
      await tx.order.update({ where: { id: ret.orderId }, data: { status: "RETURNED", returnStatus: "COMPLETED", returnReason: ret.reason } });
      await tx.orderStatusHistory.create({ data: { orderId: ret.orderId, status: "RETURNED", note: resolution ?? "Return completed", userId: auth.user.id } });
      for (const it of ret.order.items) {
        await tx.productVariant.update({ where: { id: it.productVariantId }, data: { stock: { increment: it.quantity } } });
        await tx.stockLog.create({ data: { variantId: it.productVariantId, quantity: it.quantity, reason: "RETURN", note: `Return ${ret.order.orderNumber}`, userId: auth.user.id } });
      }
    }
  });
  return NextResponse.json({ ok: true });
}
