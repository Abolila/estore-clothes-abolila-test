import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/api-auth";
import { hasPermission } from "@/lib/permissions";

export async function GET() {
  const auth = await requireSession();
  if (auth instanceof NextResponse) return auth;

  const items: Array<{
    id: string;
    kind: "order" | "cash" | "return" | "stock";
    title: string;
    href: string;
  }> = [];

  if (hasPermission(auth.user.role, "orders.view")) {
    const pending = await prisma.order.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "desc" },
      take: 8,
      select: { id: true, orderNumber: true, customerName: true },
    });
    for (const order of pending) {
      items.push({
        id: `order-${order.id}`,
        kind: "order",
        title: order.orderNumber,
        href: `/admin/orders/${order.id}`,
      });
    }
  }

  if (hasPermission(auth.user.role, "settlements.view")) {
    const unpaid = await prisma.order.findMany({
      where: { status: "DELIVERED", paymentStatus: "UNPAID" },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, orderNumber: true },
    });
    for (const order of unpaid) {
      items.push({
        id: `cash-${order.id}`,
        kind: "cash",
        title: order.orderNumber,
        href: "/admin/settlements",
      });
    }
  }

  if (hasPermission(auth.user.role, "orders.view")) {
    const returns = await prisma.returnRequest.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, order: { select: { orderNumber: true } } },
    });
    for (const row of returns) {
      items.push({
        id: `return-${row.id}`,
        kind: "return",
        title: row.order.orderNumber,
        href: "/admin/returns",
      });
    }
  }

  if (hasPermission(auth.user.role, "orders.view")) {
    const alerts = await prisma.stockAlert.findMany({
      where: { status: "OPEN" },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, size: true, product: { select: { slug: true } } },
    });
    for (const alert of alerts) {
      items.push({
        id: `stock-${alert.id}`,
        kind: "stock",
        title: `${alert.product.slug} ${alert.size}`,
        href: "/admin/stock-alerts",
      });
    }
  }

  return NextResponse.json({ count: items.length, items });
}
