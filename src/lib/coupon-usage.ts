import { prisma } from "@/lib/prisma";
import { normalizePhone } from "@/lib/utils";

export type CouponUsageIdentity = {
  couponId: string;
  couponCode: string;
  customerId?: string | null;
  phone?: string | null;
  sessionId?: string | null;
};

const SESSION_ID_PATTERN = /^[A-Za-z0-9._-]{8,80}$/;

export function sanitizeSessionId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const sessionId = value.trim();
  if (!sessionId || sessionId === "guest" || !SESSION_ID_PATTERN.test(sessionId)) {
    return null;
  }
  return sessionId;
}

/**
 * Count prior uses of a coupon for this shopper.
 * Identity comes from the signed-in session, the checkout phone, and the
 * browser session — never from a client-supplied customer id.
 * Cancelled orders do not consume a per-customer use.
 */
export async function countCouponUsesForCustomer(
  identity: CouponUsageIdentity,
): Promise<number> {
  const customerId = identity.customerId?.trim() || null;
  const phone =
    typeof identity.phone === "string" ? normalizePhone(identity.phone) : null;
  const sessionId = sanitizeSessionId(identity.sessionId);

  if (!customerId && !phone && !sessionId) {
    return 0;
  }

  const usageOr: Array<{ userId: string } | { sessionId: string }> = [];
  if (customerId) usageOr.push({ userId: customerId });
  if (sessionId) usageOr.push({ sessionId });

  const orderOr: Array<{ customerId: string } | { phone: string }> = [];
  if (customerId) orderOr.push({ customerId });
  if (phone) orderOr.push({ phone });

  const [usages, orders] = await Promise.all([
    usageOr.length
      ? prisma.couponUsage.findMany({
          where: { couponId: identity.couponId, OR: usageOr },
          select: { orderId: true },
        })
      : Promise.resolve([]),
    orderOr.length
      ? prisma.order.findMany({
          where: {
            couponCode: identity.couponCode,
            status: { not: "CANCELLED" },
            OR: orderOr,
          },
          select: { id: true },
        })
      : Promise.resolve([]),
  ]);

  const orderIds = new Set(orders.map((order) => order.id));

  if (usages.length > 0) {
    const usageOrders = await prisma.order.findMany({
      where: {
        id: { in: usages.map((usage) => usage.orderId) },
        status: { not: "CANCELLED" },
      },
      select: { id: true },
    });
    for (const order of usageOrders) {
      orderIds.add(order.id);
    }
  }

  return orderIds.size;
}

export async function loadCouponUsageCount(
  identity: CouponUsageIdentity,
): Promise<Map<string, number>> {
  const used = await countCouponUsesForCustomer(identity);
  return new Map([[identity.couponId, used]]);
}
