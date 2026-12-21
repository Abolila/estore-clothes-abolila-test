import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/api-auth";
import { computeOrderTotal } from "@/lib/delivery-pricing";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: Ctx) {
  try {
    const auth = await requirePermission("orders.view");
    if (auth instanceof NextResponse) return auth;

    const { id } = await context.params;
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            variant: {
              include: {
                product: { include: { translations: true } },
              },
            },
          },
        },
        customer: {
          select: { id: true, name: true, email: true, phone: true },
        },
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    return NextResponse.json({ order });
  } catch (error) {
    console.error("Order GET error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, context: Ctx) {
  try {
    const auth = await requirePermission("orders.update");
    if (auth instanceof NextResponse) return auth;
    const { user } = auth;
    const { id } = await context.params;
    const data = await request.json();

    const currentOrder = await prisma.order.findUnique({ where: { id } });
    if (!currentOrder) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const subtotal =
      data.subtotal !== undefined
        ? Number(data.subtotal)
        : Number(currentOrder.subtotal);
    const discount =
      data.discount !== undefined
        ? Number(data.discount)
        : Number(currentOrder.discount);
    const shipping =
      data.shipping !== undefined
        ? Number(data.shipping)
        : Number(currentOrder.shipping);
    const giftWrap =
      data.giftWrap !== undefined
        ? Number(data.giftWrap)
        : Number(currentOrder.giftWrap);

    const taxAmount = Number(currentOrder.taxAmount) || 0;
    const total = computeOrderTotal({
      subtotal,
      discount,
      shipping,
      giftWrap,
      taxAmount,
    });

    const invoiceTouched =
      data.shipping !== undefined ||
      data.discount !== undefined ||
      data.giftWrap !== undefined ||
      data.total !== undefined ||
      data.subtotal !== undefined;

    const order = await prisma.order.update({
      where: { id },
      data: {
        ...(data.customerName !== undefined && { customerName: data.customerName }),
        ...(data.shippingCity !== undefined && { shippingCity: data.shippingCity }),
        ...(data.shippingArea !== undefined && { shippingArea: data.shippingArea }),
        ...(data.shippingZone !== undefined && { shippingZone: data.shippingZone }),
        ...(data.shippingAddress !== undefined && { shippingAddress: data.shippingAddress }),
        ...(data.notes !== undefined && { notes: data.notes }),
        ...(data.deliveryFeeNote !== undefined && {
          deliveryFeeNote: data.deliveryFeeNote,
        }),
        paymentMethod: "COD",
        subtotal,
        discount,
        shipping,
        giftWrap,
        total,
        ...(invoiceTouched && {
          invoiceAdjustedAt: new Date(),
          invoiceAdjustedBy: user.id,
        }),
      },
      include: {
        items: {
          include: {
            variant: { include: { product: { include: { translations: true } } } },
          },
        },
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "ORDER_INVOICE_UPDATE",
        entityType: "Order",
        entityId: order.id,
        changes: {
          before: {
            subtotal: currentOrder.subtotal,
            discount: currentOrder.discount,
            shipping: currentOrder.shipping,
            giftWrap: currentOrder.giftWrap,
            total: currentOrder.total,
          },
          after: {
            subtotal: order.subtotal,
            discount: order.discount,
            shipping: order.shipping,
            giftWrap: order.giftWrap,
            total: order.total,
            deliveryFeeNote: order.deliveryFeeNote,
          },
        },
      },
    });

    return NextResponse.json({ order });
  } catch (error) {
    console.error("Order PATCH error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}