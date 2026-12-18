import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/api-auth";

export async function GET() {
  const auth = await requirePermission("settlements.view");
  if (auth instanceof NextResponse) return auth;
  const rows = await prisma.settlement.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { deliveryCompany: true },
  });
  return NextResponse.json({
    settlements: rows.map((s) => ({
      ...s,
      expectedAmount: Number(s.expectedAmount),
      feesAmount: Number(s.feesAmount),
      receivedAmount: Number(s.receivedAmount),
    })),
  });
}

const createSchema = z.object({
  deliveryCompanyId: z.string().min(1),
  receivedAmount: z.number().min(0).optional(),
  orderIds: z.array(z.string()).min(1),
  note: z.string().max(500).optional(),
});

/**
 * Batch the recorded cash collections of one courier:
 * expected = cash collected − courier fees; the batch is SETTLED when received ≥ expected.
 */
export async function POST(request: NextRequest) {
  const auth = await requirePermission("settlements.manage");
  if (auth instanceof NextResponse) return auth;
  const parsed = createSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Validation failed", issues: parsed.error.issues }, { status: 400 });
  const { deliveryCompanyId, receivedAmount = 0, orderIds, note } = parsed.data;

  const company = await prisma.deliveryCompany.findUnique({ where: { id: deliveryCompanyId } });
  if (!company) return NextResponse.json({ error: "Delivery company not found" }, { status: 404 });

  const collections = await prisma.orderCashCollection.findMany({
    where: { orderId: { in: orderIds }, settlementId: null, order: { deliveryCompanyId } },
  });
  if (collections.length === 0)
    return NextResponse.json({ error: "No unsettled cash collections for this courier" }, { status: 400 });

  const collected = collections.reduce((a, c) => a + Number(c.amount), 0);
  const fees = Number(company.fee) * collections.length;
  const expected = Math.round((collected - fees) * 100) / 100;

  const settlement = await prisma.$transaction(async (tx) => {
    const s = await tx.settlement.create({
      data: {
        deliveryCompanyId, expectedAmount: expected, feesAmount: fees, receivedAmount, ordersCount: collections.length,
        status: receivedAmount >= expected ? "SETTLED" : "OPEN", note, createdById: auth.user.id,
      },
    });
    await tx.orderCashCollection.updateMany({ where: { id: { in: collections.map((c) => c.id) } }, data: { settlementId: s.id } });
    return s;
  });
  return NextResponse.json({ settlement }, { status: 201 });
}

/** Record a (further) payment received from the courier on an OPEN batch. */
export async function PATCH(request: NextRequest) {
  const auth = await requirePermission("settlements.manage");
  if (auth instanceof NextResponse) return auth;
  const parsed = z.object({ id: z.string(), receivedAmount: z.number().min(0) }).safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  const s = await prisma.settlement.findUnique({ where: { id: parsed.data.id } });
  if (!s) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const updated = await prisma.settlement.update({
    where: { id: s.id },
    data: { receivedAmount: parsed.data.receivedAmount, status: parsed.data.receivedAmount >= Number(s.expectedAmount) ? "SETTLED" : "OPEN" },
  });
  return NextResponse.json({ settlement: updated });
}
