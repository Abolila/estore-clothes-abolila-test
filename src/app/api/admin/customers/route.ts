import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/api-auth";

/** Registered customers + guest customers (grouped by phone) with order stats. ?q= search */
export async function GET(request: NextRequest) {
  const auth = await requirePermission("customers.view");
  if (auth instanceof NextResponse) return auth;
  const q = request.nextUrl.searchParams.get("q")?.trim();

  const orders = await prisma.order.findMany({
    where: q ? { OR: [{ phone: { contains: q } }, { customerName: { contains: q, mode: "insensitive" } }] } : undefined,
    select: { phone: true, customerName: true, customerId: true, total: true, status: true, createdAt: true, shippingCity: true, shippingZone: true },
    orderBy: { createdAt: "desc" },
    take: 5000,
  });
  const byPhone = new Map<string, { phone: string; name: string | null; registered: boolean; orders: number; spent: number; lastOrderAt: Date; city: string | null; zone: string | null }>();
  for (const o of orders) {
    const cur = byPhone.get(o.phone);
    const spent = o.status === "CANCELLED" || o.status === "RETURNED" ? 0 : Number(o.total);
    if (cur) { cur.orders += 1; cur.spent += spent; cur.registered ||= !!o.customerId; }
    else byPhone.set(o.phone, { phone: o.phone, name: o.customerName, registered: !!o.customerId, orders: 1, spent, lastOrderAt: o.createdAt, city: o.shippingCity, zone: o.shippingZone });
  }
  const customers = [...byPhone.values()].sort((a, b) => b.spent - a.spent);
  return NextResponse.json({ customers, count: customers.length });
}
