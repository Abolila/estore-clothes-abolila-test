import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/api-auth";

const num = (v: unknown) => Number(v ?? 0);

/** Sales summary for the admin Reports page. ?days=30 (1–365) */
export async function GET(request: NextRequest) {
  const auth = await requirePermission("reports.view");
  if (auth instanceof NextResponse) return auth;
  const days = Math.min(365, Math.max(1, parseInt(request.nextUrl.searchParams.get("days") || "30", 10) || 30));
  const locale = request.nextUrl.searchParams.get("locale") || "en";
  const since = new Date(Date.now() - days * 86400000);

  const valid = { createdAt: { gte: since }, status: { notIn: ["CANCELLED" as const] } };
  const [orders, byStatus, items, pendingCash] = await Promise.all([
    prisma.order.findMany({ where: valid, select: { createdAt: true, total: true, subtotal: true, discount: true, shipping: true, taxAmount: true, shippingZone: true } }),
    prisma.order.groupBy({ by: ["status"], where: { createdAt: { gte: since } }, _count: { _all: true }, _sum: { total: true } }),
    prisma.orderItem.findMany({
      where: { order: valid },
      select: { quantity: true, price: true, variant: { select: { product: { select: { slug: true, translations: { select: { locale: true, name: true } } } } } } },
    }),
    prisma.order.aggregate({ where: { paymentStatus: "UNPAID", status: { in: ["DELIVERED", "OUT_FOR_DELIVERY"] } }, _sum: { total: true }, _count: { _all: true } }),
  ]);

  const daily = new Map<string, { revenue: number; orders: number }>();
  const zones = new Map<string, { revenue: number; orders: number }>();
  for (const o of orders) {
    const d = o.createdAt.toISOString().slice(0, 10);
    const cur = daily.get(d) ?? { revenue: 0, orders: 0 };
    daily.set(d, { revenue: cur.revenue + num(o.total), orders: cur.orders + 1 });
    const z = o.shippingZone ?? "unknown";
    const zc = zones.get(z) ?? { revenue: 0, orders: 0 };
    zones.set(z, { revenue: zc.revenue + num(o.total), orders: zc.orders + 1 });
  }
  const top = new Map<string, { slug: string; name: string; qty: number; revenue: number }>();
  for (const it of items) {
    const p = it.variant.product;
    const name = p.translations.find((t) => t.locale === locale)?.name || p.translations.find((t) => t.locale === "en")?.name || p.slug;
    const cur = top.get(p.slug) ?? { slug: p.slug, name, qty: 0, revenue: 0 };
    top.set(p.slug, { ...cur, qty: cur.qty + it.quantity, revenue: cur.revenue + it.quantity * num(it.price) });
  }

  const revenue = orders.reduce((a, o) => a + num(o.total), 0);
  return NextResponse.json({
    days,
    totals: {
      orders: orders.length,
      revenue,
      averageOrder: orders.length ? revenue / orders.length : 0,
      discounts: orders.reduce((a, o) => a + num(o.discount), 0),
      shipping: orders.reduce((a, o) => a + num(o.shipping), 0),
      tax: orders.reduce((a, o) => a + num(o.taxAmount), 0),
      cashAwaiting: { amount: num(pendingCash._sum.total), orders: pendingCash._count._all },
    },
    byStatus: byStatus.map((s) => ({ status: s.status, orders: s._count._all, total: num(s._sum.total) })),
    daily: [...daily.entries()].sort().map(([date, v]) => ({ date, ...v })),
    byZone: [...zones.entries()].map(([zone, v]) => ({ zone, ...v })),
    topProducts: [...top.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 10),
  });
}
