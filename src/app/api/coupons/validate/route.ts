import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { resolveCustomerOrderStats } from "@/lib/customer-order-stats";
import {
  countCouponUsesForCustomer,
  sanitizeSessionId,
} from "@/lib/coupon-usage";
import { getFreeShippingThreshold } from "@/lib/free-shipping";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { code, subtotal, items } = body;

    if (!code) {
      return NextResponse.json(
        { error: "COUPON_NOT_FOUND", valid: false },
        { status: 400 }
      );
    }

    const coupon = await prisma.coupon.findUnique({
      where: { code: String(code).toUpperCase() },
    });

    if (!coupon) {
      return NextResponse.json(
        { error: "COUPON_NOT_FOUND", valid: false },
        { status: 404 }
      );
    }

    const now = new Date();

    if (coupon.status !== "ACTIVE") {
      return NextResponse.json(
        { error: "COUPON_INACTIVE", valid: false },
        { status: 400 }
      );
    }

    if (coupon.startsAt > now) {
      return NextResponse.json(
        { error: "COUPON_NOT_STARTED", valid: false },
        { status: 400 }
      );
    }

    if (coupon.expiresAt && coupon.expiresAt < now) {
      return NextResponse.json(
        { error: "COUPON_EXPIRED", valid: false },
        { status: 400 }
      );
    }

    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
      return NextResponse.json(
        { error: "COUPON_LIMIT_REACHED", valid: false },
        { status: 400 }
      );
    }

    // Never trust a client-supplied user id for coupon limits.
    const sessionUser = await getCurrentUser();
    const sessionId = sanitizeSessionId(body.sessionId);
    const phone = typeof body.phone === "string" ? body.phone : null;

    if (coupon.usageLimitPerUser) {
      const used = await countCouponUsesForCustomer({
        couponId: coupon.id,
        couponCode: coupon.code,
        customerId: sessionUser?.id ?? null,
        phone,
        sessionId,
      });
      if (used >= coupon.usageLimitPerUser) {
        return NextResponse.json(
          { error: "COUPON_USER_LIMIT_REACHED", valid: false },
          { status: 400 }
        );
      }
    }

    if (coupon.firstOrderOnly) {
      const stats = await resolveCustomerOrderStats({
        sessionId: sessionId ?? "guest",
        customerId: sessionUser?.id ?? null,
        phone,
      });
      if (!stats.isFirstOrder) {
        return NextResponse.json(
          { error: "COUPON_FIRST_ORDER_ONLY", valid: false },
          { status: 400 }
        );
      }
    }

    const minOrderAmount =
      coupon.discountType === "FREE_SHIPPING"
        ? await getFreeShippingThreshold()
        : coupon.minOrderAmount != null
          ? Number(coupon.minOrderAmount)
          : 0;
    if (minOrderAmount && subtotal < minOrderAmount) {
      return NextResponse.json(
        {
          error: "COUPON_MIN_ORDER_NOT_MET",
          valid: false,
          minOrderAmount,
        },
        { status: 400 }
      );
    }

    if (coupon.categoryIds.length > 0 && items) {
      const hasMatchingCategory = items.some(
        (item: { categoryId?: string }) =>
          item.categoryId && coupon.categoryIds.includes(item.categoryId)
      );
      if (!hasMatchingCategory) {
        return NextResponse.json(
          { error: "COUPON_CATEGORY_MISMATCH", valid: false },
          { status: 400 }
        );
      }
    }

    if (coupon.productIds.length > 0 && items) {
      const hasMatchingProduct = items.some(
        (item: { productId: string }) => coupon.productIds.includes(item.productId)
      );
      if (!hasMatchingProduct) {
        return NextResponse.json(
          { error: "COUPON_PRODUCT_MISMATCH", valid: false },
          { status: 400 }
        );
      }
    }

    let discountAmount = 0;
    let applicableSubtotal = subtotal;

    if ((coupon.categoryIds.length > 0 || coupon.productIds.length > 0) && items) {
      applicableSubtotal = items
        .filter((item: { productId: string; categoryId?: string; price: number; quantity: number }) => {
          if (coupon.productIds.length > 0) {
            return coupon.productIds.includes(item.productId);
          }
          if (coupon.categoryIds.length > 0) {
            return item.categoryId && coupon.categoryIds.includes(item.categoryId);
          }
          return true;
        })
        .reduce((sum: number, item: { price: number; quantity: number }) => sum + item.price * item.quantity, 0);
    }

    switch (coupon.discountType) {
      case "PERCENTAGE":
        discountAmount = (applicableSubtotal * Number(coupon.discountValue)) / 100;
        break;
      case "FIXED_AMOUNT":
        discountAmount = Math.min(Number(coupon.discountValue), applicableSubtotal);
        break;
      case "FREE_SHIPPING":
        discountAmount = 0;
        break;
    }

    if (coupon.maxDiscount) {
      discountAmount = Math.min(discountAmount, Number(coupon.maxDiscount));
    }

    return NextResponse.json({
      valid: true,
      coupon: {
        id: coupon.id,
        code: coupon.code,
        description: coupon.description,
        discountType: coupon.discountType,
        discountValue: Number(coupon.discountValue),
        discountAmount: Math.round(discountAmount * 100) / 100,
        maxDiscount: coupon.maxDiscount ? Number(coupon.maxDiscount) : null,
      },
    });
  } catch (error) {
    console.error("Error validating coupon:", error);
    return NextResponse.json(
      { error: "Failed to validate coupon", valid: false },
      { status: 500 }
    );
  }
}
