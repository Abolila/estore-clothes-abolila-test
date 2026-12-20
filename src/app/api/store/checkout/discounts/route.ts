import { NextRequest, NextResponse } from "next/server";
import { calculateDiscountsWithCampaigns } from "@/lib/campaign-engine";
import { loadCheckoutDiscountContext } from "@/lib/load-checkout-discounts";
import { getFreeShippingThreshold, qualifiesForFreeShipping } from "@/lib/free-shipping";
import { quoteDeliveryFee } from "@/lib/delivery-pricing";
import type { CartItem } from "@/lib/discounts";
import { resolveCustomerOrderStats } from "@/lib/customer-order-stats";
import { getCurrentUser } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const items = (body.items ?? []) as CartItem[];
    const couponCode = body.couponCode as string | undefined;
    const locale = (body.locale as string) || "en";
    const deliveryInput = body.delivery ?? {};

    const subtotal = items.reduce(
      (s, i) => s + i.price * i.quantity,
      0,
    );

    const threshold = await getFreeShippingThreshold();
    const quote = await quoteDeliveryFee(deliveryInput);
    let baseShipping = quote.deliveryFee;
    if (qualifiesForFreeShipping(subtotal, threshold)) {
      baseShipping = 0;
    }

    const ctx = await loadCheckoutDiscountContext(couponCode, locale);
    // Never trust client-supplied customerId (first-order promo abuse).
    const sessionUser = await getCurrentUser();
    const stats = await resolveCustomerOrderStats({
      sessionId: typeof body.sessionId === "string" ? body.sessionId : "guest",
      customerId: sessionUser?.id ?? null,
      phone: body.phone ?? deliveryInput.phone ?? null,
    });
    const customer = {
      sessionId: typeof body.sessionId === "string" ? body.sessionId : "guest",
      orderCount: stats.orderCount,
      isFirstOrder: stats.isFirstOrder,
      couponUsageCount: new Map<string, number>(),
    };

    const calc = calculateDiscountsWithCampaigns({
      items,
      baseShipping,
      customer,
      coupon: ctx.coupon,
      autoDiscounts: ctx.autoDiscounts,
      activeSaleEvent: ctx.activeSaleEvent,
      campaigns: ctx.campaigns,
      matrix: ctx.matrix,
      locale,
    });

    return NextResponse.json({
      ...calc,
      freeShippingThreshold: threshold,
      freeShippingQualified: qualifiesForFreeShipping(subtotal, threshold),
    });
  } catch (error) {
    console.error("Checkout discounts error:", error);
    return NextResponse.json(
      { error: "Failed to calculate discounts" },
      { status: 500 },
    );
  }
}