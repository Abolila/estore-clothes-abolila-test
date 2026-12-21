import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/api-auth";
import { hasPermission } from "@/lib/permissions";

export async function GET(request: NextRequest) {
  const auth = await requireSession();
  if (auth instanceof NextResponse) return auth;

  const q = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  const locale = request.nextUrl.searchParams.get("locale") || "en";
  if (q.length < 2) {
    return NextResponse.json({ results: [] });
  }

  const results: Array<{
    type: "product" | "order" | "customer";
    id: string;
    title: string;
    subtitle?: string;
    href: string;
  }> = [];

  if (hasPermission(auth.user.role, "products.view")) {
    const products = await prisma.product.findMany({
      where: {
        OR: [
          { slug: { contains: q, mode: "insensitive" } },
          { translations: { some: { name: { contains: q, mode: "insensitive" } } } },
          { variants: { some: { sku: { contains: q, mode: "insensitive" } } } },
        ],
      },
      include: { translations: true },
      take: 5,
    });
    for (const product of products) {
      const name =
        product.translations.find((t) => t.locale === locale)?.name ||
        product.translations.find((t) => t.locale === "en")?.name ||
        product.slug;
      results.push({
        type: "product",
        id: product.id,
        title: name,
        subtitle: product.slug,
        href: `/${locale}/admin/products/${product.id}`,
      });
    }
  }

  if (hasPermission(auth.user.role, "orders.view")) {
    const orders = await prisma.order.findMany({
      where: {
        OR: [
          { orderNumber: { contains: q, mode: "insensitive" } },
          { customerName: { contains: q, mode: "insensitive" } },
          { phone: { contains: q, mode: "insensitive" } },
        ],
      },
      take: 5,
      orderBy: { createdAt: "desc" },
    });
    for (const order of orders) {
      results.push({
        type: "order",
        id: order.id,
        title: order.orderNumber,
        subtitle: order.customerName || order.phone,
        href: `/${locale}/admin/orders/${order.id}`,
      });
    }
  }

  if (hasPermission(auth.user.role, "customers.view")) {
    const orders = await prisma.order.findMany({
      where: {
        OR: [
          { customerName: { contains: q, mode: "insensitive" } },
          { phone: { contains: q, mode: "insensitive" } },
        ],
      },
      select: { phone: true, customerName: true },
      take: 20,
      orderBy: { createdAt: "desc" },
    });
    const seen = new Set<string>();
    for (const order of orders) {
      if (seen.has(order.phone)) continue;
      seen.add(order.phone);
      results.push({
        type: "customer",
        id: order.phone,
        title: order.customerName || order.phone,
        subtitle: order.phone,
        href: `/${locale}/admin/customers?q=${encodeURIComponent(order.phone)}`,
      });
      if (seen.size >= 5) break;
    }
  }

  return NextResponse.json({ results });
}
