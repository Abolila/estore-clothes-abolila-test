import { brand } from "@/config/store.config";
import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { generateOrderNumber } from "@/lib/utils";
import { quoteDeliveryFee } from "@/lib/delivery-pricing";
import { ensureDefaultDeliveryZones } from "@/lib/ensure-delivery-zones";
import { calculateDiscountsWithCampaigns } from "@/lib/campaign-engine";
import { loadCheckoutDiscountContext } from "@/lib/load-checkout-discounts";
import {
  getFreeShippingThreshold,
  qualifiesForFreeShipping,
} from "@/lib/free-shipping";
import { discountSourceGroup } from "@/lib/discount-line-map";
import type { CartItem } from "@/lib/discounts";
import { requirePermission } from "@/lib/api-auth";
import { getCurrentUser } from "@/lib/auth";
import { normalizePhone } from "@/lib/utils";
import { resolveCustomerOrderStats } from "@/lib/customer-order-stats";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  loadCouponUsageCount,
  sanitizeSessionId,
} from "@/lib/coupon-usage";
import { isPublishedProductStatus } from "@/lib/product-queries";

function parseCheckoutItems(
  items: unknown,
):
  | { ok: true; items: Array<{ variantId: string; quantity: number }> }
  | { ok: false; error: string } {
  if (!Array.isArray(items) || items.length === 0) {
    return { ok: false, error: "No items provided" };
  }

  const parsed: Array<{ variantId: string; quantity: number }> = [];
  for (const item of items) {
    if (!item || typeof item !== "object") {
      return { ok: false, error: "Invalid order item" };
    }
    const variantId = (item as { variantId?: unknown }).variantId;
    const quantity = (item as { quantity?: unknown }).quantity;
    if (typeof variantId !== "string" || !variantId.trim()) {
      return { ok: false, error: "Each item needs a variant" };
    }
    if (
      typeof quantity !== "number" ||
      !Number.isInteger(quantity) ||
      quantity < 1
    ) {
      return { ok: false, error: "Quantity must be a positive integer" };
    }
    parsed.push({ variantId, quantity });
  }
  return { ok: true, items: parsed };
}

type TransactionClient = Omit<
  typeof prisma,
  "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends"
>;

export async function GET(request: NextRequest) {
  const auth = await requirePermission("orders.view");
  if (auth instanceof NextResponse) return auth;

  try {
    const searchParams = request.nextUrl.searchParams;
    const orderNumber = searchParams.get("orderNumber");
    const phone = searchParams.get("phone");
    if (orderNumber || phone) {
      return NextResponse.json(
        {
          error:
            "Use GET /api/orders/track with orderNumber and phone for guest lookup",
        },
        { status: 400 },
      );
    }
    const status = searchParams.get("status");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (status) {
      where.status = status;
    }

    const search = searchParams.get("search")?.trim();
    if (search) {
      where.OR = [
        { orderNumber: { contains: search, mode: "insensitive" } },
        { customerName: { contains: search, mode: "insensitive" } },
        { phone: { contains: search, mode: "insensitive" } },
      ];
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        include: {
          cashCollection: true,
          deliveryCompanyRef: true,
          items: {
            include: {
              variant: {
                include: {
                  product: {
                    include: {
                      translations: true,
                    },
                  },
                },
              },
            },
          },
          customer: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
            },
          },
        },
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      prisma.order.count({ where }),
    ]);

    return NextResponse.json({
      orders,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Error fetching orders:", error);
    return NextResponse.json(
      { error: "Failed to fetch orders" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const orderLimit = checkRateLimit(`orders:${ip}`, 20, 15 * 60 * 1000);
    if (!orderLimit.allowed) {
      return NextResponse.json(
        { error: "Too many orders, try again later" },
        {
          status: 429,
          headers: orderLimit.retryAfterSec
            ? { "Retry-After": String(orderLimit.retryAfterSec) }
            : undefined,
        },
      );
    }

    const body = await request.json();
    const {
      items,
      shippingAddress,
      phone: rawPhone,
      notes,
      couponCode,
      couponDiscount: _clientCouponDiscount,
      isGift,
      giftMessage,
      giftWrapCost,
    } = body;

    if (!rawPhone || typeof rawPhone !== "string") {
      return NextResponse.json({ error: "Phone is required" }, { status: 400 });
    }
    const phone = normalizePhone(rawPhone);
    if (!phone) {
      return NextResponse.json(
        { error: "Invalid phone (use +970 or +972, or local 05…)" },
        { status: 400 },
      );
    }

    const phoneLimit = checkRateLimit(`orders-phone:${phone}`, 10, 15 * 60 * 1000);
    if (!phoneLimit.allowed) {
      return NextResponse.json(
        { error: "Too many orders for this phone, try again later" },
        {
          status: 429,
          headers: phoneLimit.retryAfterSec
            ? { "Retry-After": String(phoneLimit.retryAfterSec) }
            : undefined,
        },
      );
    }

    const parsedItems = parseCheckoutItems(items);
    if (!parsedItems.ok) {
      return NextResponse.json({ error: parsedItems.error }, { status: 400 });
    }
    const checkoutItems = parsedItems.items;

    // A double submit of the last unit must return the order already created,
    // not fail the stock check after the first request consumed that unit.
    const requestedItems = checkoutItems.map((item) => ({
      productVariantId: item.variantId,
      quantity: item.quantity,
    }));
    const earlyDuplicate = await prisma.order.findFirst({
      where: {
        phone,
        createdAt: { gte: new Date(Date.now() - 20_000) },
        status: "PENDING",
      },
      include: { items: true },
      orderBy: { createdAt: "desc" },
    });
    if (earlyDuplicate) {
      const sameItems =
        earlyDuplicate.items.length === requestedItems.length &&
        requestedItems.every((line: { productVariantId: string; quantity: number }) =>
          earlyDuplicate.items.some(
            (existing: { productVariantId: string; quantity: number }) =>
              existing.productVariantId === line.productVariantId &&
              existing.quantity === line.quantity,
          ),
        );
      if (sameItems) {
        return NextResponse.json(earlyDuplicate, { status: 200 });
      }
    }

    // Never trust client-supplied customerId (promo / identity abuse).
    const sessionUser = await getCurrentUser();
    const customerId = sessionUser?.id ?? null;

    const variantIds = checkoutItems.map((item) => item.variantId);
    const variants = await prisma.productVariant.findMany({
      where: { id: { in: variantIds } },
      include: { product: true },
    });

    const cartItems: CartItem[] = [];

    let subtotal = 0;
    const orderItems: Array<{
      productVariantId: string;
      quantity: number;
      price: number;
    }> = [];

    for (const item of checkoutItems) {
      const variant = variants.find((v: { id: string }) => v.id === item.variantId);
      if (!variant) {
        return NextResponse.json(
          { error: `Product variant ${item.variantId} not found` },
          { status: 400 }
        );
      }

      if (!isPublishedProductStatus(variant.product.status)) {
        return NextResponse.json(
          { error: "Product is not available" },
          { status: 400 },
        );
      }

      if (variant.stock < item.quantity) {
        return NextResponse.json(
          { error: `Insufficient stock for variant ${item.variantId}` },
          { status: 400 }
        );
      }

      const price = Number(variant.product.price);
      subtotal += price * item.quantity;

      orderItems.push({
        productVariantId: item.variantId,
        quantity: item.quantity,
        price,
      });

      cartItems.push({
        variantId: item.variantId,
        productId: variant.productId,
        categoryId: variant.product.categoryId ?? undefined,
        price,
        quantity: item.quantity,
        name: variant.product.slug,
      });
    }

    await ensureDefaultDeliveryZones();
    const quote = await quoteDeliveryFee({
      zoneId: shippingAddress?.zoneId,
      zoneSlug: shippingAddress?.zoneSlug,
      cityId: shippingAddress?.cityId,
      cityName: shippingAddress?.city ?? body.shippingCity,
      area: shippingAddress?.area ?? body.shippingArea,
      addressLine:
        typeof shippingAddress?.street === "string"
          ? shippingAddress.street
          : body.shippingAddressLine,
    });

    const threshold = await getFreeShippingThreshold();
    let baseShipping = quote.deliveryFee;
    if (qualifiesForFreeShipping(subtotal, threshold)) {
      baseShipping = 0;
    }

    const ctx = await loadCheckoutDiscountContext(couponCode, (body.locale as string) || "en");
    const sessionId = sanitizeSessionId(body.sessionId) ?? "guest";
    const orderStats = await resolveCustomerOrderStats({
      sessionId,
      customerId,
      phone,
    });
    const couponUsageCount = ctx.coupon
      ? await loadCouponUsageCount({
          couponId: ctx.coupon.id,
          couponCode: ctx.coupon.code,
          customerId,
          phone,
          sessionId,
        })
      : new Map<string, number>();
    const discountCalc = calculateDiscountsWithCampaigns({
      items: cartItems,
      baseShipping,
      customer: {
        userId: customerId ?? undefined,
        sessionId,
        orderCount: orderStats.orderCount,
        isFirstOrder: orderStats.isFirstOrder,
        couponUsageCount,
      },
      coupon: ctx.coupon,
      autoDiscounts: ctx.autoDiscounts,
      activeSaleEvent: ctx.activeSaleEvent,
      campaigns: ctx.campaigns,
      matrix: ctx.matrix,
      locale: (body.locale as string) || "en",
    });

    const discount = discountCalc.totalDiscount;
    // Gift-wrap price is server-side config; the client only signals whether it wants wrapping.
    const giftWrap = Number(giftWrapCost) > 0 ? brand.giftWrapPrice : 0;
    const shipping = discountCalc.finalShipping;
    const taxRate = Number(quote.taxRate) || 0;
    const taxAmount = Math.round(discountCalc.finalSubtotal * taxRate) / 100;
    const total = Math.round((discountCalc.finalSubtotal + shipping + giftWrap + taxAmount) * 100) / 100;

    const couponLine = discountCalc.discounts.find((d) => d.type === "coupon");
    const persistedCouponCode = couponLine?.code ?? null;
    const persistedCouponDiscount =
      couponLine && couponLine.discountType !== "FREE_SHIPPING"
        ? couponLine.amount
        : couponLine?.discountType === "FREE_SHIPPING"
          ? baseShipping
          : null;

    const discountLineRows = discountCalc.discounts.map((line) => ({
      sourceGroup: discountSourceGroup(line),
      sourceId: line.code ?? null,
      label: line.name,
      discountType: line.discountType,
      amount:
        line.discountType === "FREE_SHIPPING"
          ? discountCalc.shippingDiscount
          : line.amount,
    }));

    const recentDuplicate = await prisma.order.findFirst({
      where: {
        phone,
        createdAt: { gte: new Date(Date.now() - 20_000) },
        status: "PENDING",
      },
      include: { items: true },
      orderBy: { createdAt: "desc" },
    });
    if (recentDuplicate) {
      const sameItems =
        recentDuplicate.items.length === orderItems.length &&
        orderItems.every((line) =>
          recentDuplicate.items.some(
            (existing) =>
              existing.productVariantId === line.productVariantId &&
              existing.quantity === line.quantity,
          ),
        );
      if (sameItems) {
        return NextResponse.json(recentDuplicate, { status: 200 });
      }
    }

    const order = await prisma.$transaction(async (tx: TransactionClient) => {
      for (const item of checkoutItems) {
        const updated = await tx.productVariant.updateMany({
          where: {
            id: item.variantId,
            stock: { gte: item.quantity },
            product: { status: "ACTIVE" },
          },
          data: { stock: { decrement: item.quantity } },
        });
        if (updated.count !== 1) {
          throw new Error("STOCK_CHANGED");
        }
      }

      const created = await tx.order.create({
        data: {
          orderNumber: generateOrderNumber(),
          customerId,
          subtotal,
          discount,
          shipping,
          giftWrap,
          taxAmount,
          taxRate,
          total,
          shippingAddress,
          shippingCity:
            body.shippingCity ??
            shippingAddress?.city ??
            null,
          shippingArea:
            body.shippingArea ?? shippingAddress?.area ?? null,
          shippingZone: quote.zoneSlug,
          deliveryZoneId: quote.zoneId,
          deliveryCityId: quote.cityId,
          paymentMethod: "COD",
          customerName: body.customerName ?? shippingAddress?.name ?? null,
          phone,
          notes,
          couponCode: persistedCouponCode,
          couponDiscount: persistedCouponDiscount,
          isGift: isGift || false,
          giftMessage: giftMessage || null,
          items: {
            create: orderItems,
          },
          discountLines: {
            create: discountLineRows,
          },
        },
        include: {
          items: true,
        },
      });

      if (persistedCouponCode && ctx.coupon) {
        if (ctx.coupon.usageLimitPerUser) {
          const usageOr: Array<{ userId: string } | { sessionId: string }> = [];
          if (customerId) usageOr.push({ userId: customerId });
          if (sessionId !== "guest") usageOr.push({ sessionId });
          const orderOr: Array<{ customerId: string } | { phone: string }> = [];
          if (customerId) orderOr.push({ customerId });
          orderOr.push({ phone });
          const [priorUsages, priorOrders] = await Promise.all([
            usageOr.length
              ? tx.couponUsage.findMany({
                  where: { couponId: ctx.coupon.id, OR: usageOr },
                  select: { orderId: true },
                })
              : Promise.resolve([]),
            tx.order.findMany({
              where: {
                couponCode: ctx.coupon.code,
                status: { not: "CANCELLED" },
                id: { not: created.id },
                OR: orderOr,
              },
              select: { id: true },
            }),
          ]);
          const priorIds = new Set(priorOrders.map((row) => row.id));
          if (priorUsages.length > 0) {
            const usageOrders = await tx.order.findMany({
              where: {
                id: { in: priorUsages.map((row) => row.orderId) },
                status: { not: "CANCELLED" },
              },
              select: { id: true },
            });
            for (const row of usageOrders) priorIds.add(row.id);
          }
          if (priorIds.size >= ctx.coupon.usageLimitPerUser) {
            throw new Error("COUPON_USER_LIMIT_REACHED");
          }
        }
        await tx.coupon.update({
          where: { id: ctx.coupon.id },
          data: { usedCount: { increment: 1 } },
        });
        await tx.couponUsage.create({
          data: {
            couponId: ctx.coupon.id,
            orderId: created.id,
            userId: customerId,
            sessionId: sessionId === "guest" ? null : sessionId,
            discount: persistedCouponDiscount ?? 0,
          },
        });
      }

      return created;
    });

    return NextResponse.json(order, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "STOCK_CHANGED") {
      return NextResponse.json(
        { error: "Stock changed. Please review your bag and try again." },
        { status: 409 },
      );
    }
    if (error instanceof Error && error.message === "COUPON_USER_LIMIT_REACHED") {
      return NextResponse.json(
        { error: "You've already used this coupon" },
        { status: 400 },
      );
    }
    console.error("Error creating order:", error);
    return NextResponse.json(
      { error: "Failed to create order" },
      { status: 500 }
    );
  }
}
