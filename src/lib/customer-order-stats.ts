import { prisma } from "@/lib/prisma";
import { normalizePhone } from "@/lib/utils";

export type CustomerDiscountIdentity = {
  sessionId: string;
  customerId?: string | null;
  phone?: string | null;
};

/** Server-side order history for discounts; never trust client-supplied orderCount. */
export async function resolveCustomerOrderStats(
  identity: CustomerDiscountIdentity,
): Promise<{ orderCount: number; isFirstOrder: boolean }> {
  let orderCount = 0;

  if (identity.customerId) {
    orderCount = await prisma.order.count({
      where: { customerId: identity.customerId },
    });
  } else if (identity.phone) {
    const phone = normalizePhone(identity.phone);
    if (phone) {
      orderCount = await prisma.order.count({ where: { phone } });
    }
  } else if (identity.sessionId && identity.sessionId !== "guest") {
    orderCount = await prisma.activityLog.count({
      where: {
        sessionId: identity.sessionId,
        action: "complete_order",
      },
    });
  }

  return { orderCount, isFirstOrder: orderCount === 0 };
}