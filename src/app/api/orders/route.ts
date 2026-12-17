import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { generateOrderNumber } from "@/lib/utils";
import { quoteDeliveryFee, computeOrderTotal } from "@/lib/delivery-pricing";
import { ensureDefaultDeliveryZones } from "@/lib/ensure-delivery-zones";

type TransactionClient = Omit<
  typeof prisma,
  "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends"
>;

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const orderNumber = searchParams.get("orderNumber");
    const phone = searchParams.get("phone");
    const status = searchParams.get("status");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (orderNumber) {
      where.orderNumber = orderNumber;
    }

    if (phone) {
      where.phone = phone;
    }

    if (status) {
      where.status = status;
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        include: {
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
    const body = await request.json();
    const {
      customerId,
      items,
      shippingAddress,
      phone,
      notes,
      couponCode,
      couponDiscount,
      isGift,
      giftMessage,
      giftWrapCost,
    } = body;

    const variantIds = items.map((item: { variantId: string }) => item.variantId);
    const variants = await prisma.productVariant.findMany({
      where: { id: { in: variantIds } },
      include: { product: true },
    });

    let subtotal = 0;
    const orderItems: Array<{
      productVariantId: string;
      quantity: number;
      price: number;
    }> = [];

    for (const item of items) {
      const variant = variants.find((v: { id: string }) => v.id === item.variantId);
      if (!variant) {
        return NextResponse.json(
          { error: `Product variant ${item.variantId} not found` },
          { status: 400 }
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

    const discount = couponDiscount || 0;
    const giftWrap = giftWrapCost || 0;
    const shipping = subtotal >= 200 ? 0 : quote.deliveryFee;
    const total = computeOrderTotal({ subtotal, discount, shipping, giftWrap });

    const order = await prisma.$transaction(async (tx: TransactionClient) => {
      for (const item of items) {
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: {
            stock: {
              decrement: item.quantity,
            },
          },
        });
      }

      if (couponCode) {
        await tx.coupon.update({
          where: { code: couponCode },
          data: {
            usedCount: { increment: 1 },
          },
        }).catch(() => {
          // Coupon might not exist, that's ok
        });
      }

      return tx.order.create({
        data: {
          orderNumber: generateOrderNumber(),
          customerId,
          subtotal,
          discount,
          shipping,
          giftWrap,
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
          couponCode,
          couponDiscount: couponDiscount || null,
          isGift: isGift || false,
          giftMessage: giftMessage || null,
          items: {
            create: orderItems,
          },
        },
        include: {
          items: true,
        },
      });
    });

    return NextResponse.json(order, { status: 201 });
  } catch (error) {
    console.error("Error creating order:", error);
    return NextResponse.json(
      { error: "Failed to create order" },
      { status: 500 }
    );
  }
}
