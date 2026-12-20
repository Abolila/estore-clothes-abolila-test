import { prisma } from "@/lib/prisma";
import type { AutoDiscount, Coupon } from "@/lib/discounts";
import type { MatrixRule, PromotionCampaignDto } from "@/lib/campaign-engine";
import { ensureDiscountMatrix } from "@/lib/ensure-discount-matrix";
import { getFreeShippingThreshold } from "@/lib/free-shipping";

function mapCampaign(row: {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  nameHe: string;
  kind: string;
  discountType: string;
  discountValue: unknown;
  minItemCount: number | null;
  minOrderAmount: unknown;
  stackGroup: string;
  stackable: boolean;
  priority: number;
  isActive: boolean;
  startsAt: Date | null;
  endsAt: Date | null;
}): PromotionCampaignDto {
  return {
    id: row.id,
    slug: row.slug,
    nameAr: row.nameAr,
    nameEn: row.nameEn,
    nameHe: row.nameHe,
    kind: row.kind as PromotionCampaignDto["kind"],
    discountType: row.discountType as PromotionCampaignDto["discountType"],
    discountValue: Number(row.discountValue),
    minItemCount: row.minItemCount,
    minOrderAmount: row.minOrderAmount != null ? Number(row.minOrderAmount) : null,
    stackGroup: row.stackGroup,
    stackable: row.stackable,
    priority: row.priority,
    isActive: row.isActive,
    startsAt: row.startsAt,
    endsAt: row.endsAt,
  };
}

export async function loadCheckoutDiscountContext(couponCode?: string, locale = "en") {
  await ensureDiscountMatrix();

  const [campaigns, autoRows, matrixRows, saleEvents] = await Promise.all([
    prisma.promotionCampaign.findMany({ where: { isActive: true } }),
    prisma.autoDiscount.findMany({ where: { isActive: true } }),
    prisma.discountMatrixRule.findMany(),
    prisma.saleEvent.findMany({ where: { isActive: true } }),
  ]);

  const freeShippingThreshold = await getFreeShippingThreshold();

  let coupon: Coupon | null = null;
  if (couponCode) {
    const c = await prisma.coupon.findUnique({
      where: { code: couponCode.toUpperCase() },
    });
    if (c) {
      coupon = {
        id: c.id,
        code: c.code,
        description: c.description ?? undefined,
        discountType: c.discountType,
        discountValue: Number(c.discountValue),
        minOrderAmount:
          c.discountType === "FREE_SHIPPING"
            ? freeShippingThreshold
            : c.minOrderAmount != null
              ? Number(c.minOrderAmount)
              : undefined,
        maxDiscount: c.maxDiscount != null ? Number(c.maxDiscount) : undefined,
        usageLimit: c.usageLimit ?? undefined,
        usageLimitPerUser: c.usageLimitPerUser ?? undefined,
        usedCount: c.usedCount,
        categoryIds: c.categoryIds,
        productIds: c.productIds,
        firstOrderOnly: c.firstOrderOnly,
        status: c.status,
        startsAt: c.startsAt,
        expiresAt: c.expiresAt ?? undefined,
      };
    }
  }
  const autoDiscounts: AutoDiscount[] = autoRows.map((d: (typeof autoRows)[number]) => ({
    id: d.id,
    name: d.name,
    description: d.description ?? undefined,
    discountType: d.discountType,
    discountValue: Number(d.discountValue),
    condition: d.condition as AutoDiscount["condition"],
    conditionValue:
      d.discountType === "FREE_SHIPPING"
        ? freeShippingThreshold
        : d.conditionValue
          ? Number(d.conditionValue)
          : undefined,
    categoryIds: d.categoryIds,
    priority: d.priority,
    stackable: d.stackable,
    isActive: d.isActive,
    startsAt: d.startsAt,
    endsAt: d.endsAt ?? undefined,
  }));

  const matrix: MatrixRule[] = matrixRows.map((r: (typeof matrixRows)[number]) => ({
    sourceGroup: r.sourceGroup,
    targetGroup: r.targetGroup,
    allowStack: r.allowStack,
  }));

  const activeSale =
    saleEvents.length > 0
      ? {
          id: saleEvents[0].id,
          slug: saleEvents[0].slug,
          name:
            locale === "ar"
              ? saleEvents[0].nameAr
              : locale === "he"
                ? saleEvents[0].nameHe
                : saleEvents[0].nameEn,
          discountPct: saleEvents[0].discountPct,
          categoryIds: saleEvents[0].categoryIds,
          productIds: saleEvents[0].productIds,
          isActive: saleEvents[0].isActive,
          startsAt: saleEvents[0].startsAt,
          endsAt: saleEvents[0].endsAt,
        }
      : null;

  return {
    coupon,
    campaigns: campaigns.map(mapCampaign),
    autoDiscounts,
    matrix,
    activeSaleEvent: activeSale,
  };
}