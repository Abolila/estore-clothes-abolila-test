import type {
  AutoDiscount,
  CartItem,
  Coupon,
  CustomerContext,
  DiscountCalculation,
  DiscountResult,
  SaleEvent,
} from "@/lib/discounts";
import {
  calculateAutoDiscount,
  calculateCouponDiscount,
  checkAutoDiscount,
  validateCoupon,
} from "@/lib/discounts";

export type PromotionCampaignDto = {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  nameHe: string;
  kind: "BULK_QUANTITY" | "BULK_VALUE" | "GENERAL";
  discountType: "PERCENTAGE" | "FIXED_AMOUNT" | "FREE_SHIPPING";
  discountValue: number;
  minItemCount?: number | null;
  minOrderAmount?: number | null;
  stackGroup: string;
  stackable: boolean;
  priority: number;
  isActive: boolean;
  startsAt?: Date | null;
  endsAt?: Date | null;
};

export type MatrixRule = {
  sourceGroup: string;
  targetGroup: string;
  allowStack: boolean;
};

function campaignLabel(c: PromotionCampaignDto, locale: string): string {
  if (locale === "ar") return c.nameAr;
  if (locale === "he") return c.nameHe;
  return c.nameEn;
}

function campaignApplies(
  c: PromotionCampaignDto,
  items: CartItem[],
  subtotal: number,
  now: Date,
): boolean {
  if (!c.isActive) return false;
  if (c.startsAt && c.startsAt > now) return false;
  if (c.endsAt && c.endsAt < now) return false;

  const qty = items.reduce((s, i) => s + i.quantity, 0);
  if (c.kind === "BULK_QUANTITY" && c.minItemCount != null) {
    return qty >= c.minItemCount;
  }
  if (c.kind === "BULK_VALUE" && c.minOrderAmount != null) {
    return subtotal >= c.minOrderAmount;
  }
  if (c.minItemCount != null && qty < c.minItemCount) return false;
  if (c.minOrderAmount != null && subtotal < c.minOrderAmount) return false;
  return true;
}

function campaignAmount(
  c: PromotionCampaignDto,
  subtotal: number,
): number {
  if (c.discountType === "FREE_SHIPPING") return 0;
  if (c.discountType === "PERCENTAGE") {
    return Math.round((subtotal * c.discountValue) / 100 * 100) / 100;
  }
  return Math.min(c.discountValue, subtotal);
}

function groupsFromResult(r: DiscountResult): string {
  if (r.type === "coupon") return "coupon";
  if (r.type === "sale") return "sale";
  if (r.type === "campaign") return "campaign";
  if (r.type === "auto" || r.type === "loyalty") return "auto";
  return "campaign";
}

function canStack(
  matrix: MatrixRule[],
  existing: DiscountResult[],
  newGroup: string,
): boolean {
  if (existing.length === 0) return true;
  for (const e of existing) {
    const g = groupsFromResult(e);
    const rule = matrix.find(
      (m) =>
        (m.sourceGroup === g && m.targetGroup === newGroup) ||
        (m.sourceGroup === newGroup && m.targetGroup === g),
    );
    if (rule && !rule.allowStack) return false;
    if (!rule && g !== newGroup) return false;
  }
  return true;
}

export function calculateDiscountsWithCampaigns(input: {
  items: CartItem[];
  baseShipping: number;
  customer: CustomerContext;
  coupon?: Coupon | null;
  autoDiscounts?: AutoDiscount[];
  activeSaleEvent?: SaleEvent | null;
  campaigns?: PromotionCampaignDto[];
  matrix?: MatrixRule[];
  locale?: string;
}): DiscountCalculation {
  const {
    items,
    baseShipping,
    customer,
    coupon,
    autoDiscounts = [],
    activeSaleEvent,
    campaigns = [],
    matrix = [],
    locale = "en",
  } = input;

  const subtotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );
  const discounts: DiscountResult[] = [];
  let totalDiscount = 0;
  let shippingDiscount = 0;
  const now = new Date();

  const tryAdd = (
    result: DiscountResult,
    group: string,
    stackable: boolean,
  ): boolean => {
    if (!canStack(matrix, discounts, group)) return false;
    if (!stackable && discounts.some((d) => groupsFromResult(d) !== group)) {
      return false;
    }
    if (result.discountType === "FREE_SHIPPING") {
      if (shippingDiscount < baseShipping) {
        shippingDiscount = baseShipping;
        discounts.push(result);
      }
      return true;
    }
    totalDiscount += result.amount;
    discounts.push(result);
    return true;
  };

  if (coupon) {
    const validation = validateCoupon(coupon, items, subtotal, customer);
    if (validation.valid) {
      if (coupon.discountType === "FREE_SHIPPING") {
        tryAdd(
          {
            type: "coupon",
            name: coupon.description || coupon.code,
            discountType: "FREE_SHIPPING",
            amount: baseShipping,
            code: coupon.code,
          },
          "coupon",
          false,
        );
      } else {
        const amount = calculateCouponDiscount(coupon, items, subtotal);
        tryAdd(
          {
            type: "coupon",
            name: coupon.description || coupon.code,
            discountType: coupon.discountType,
            amount,
            code: coupon.code,
          },
          "coupon",
          false,
        );
      }
    }
  }

  if (activeSaleEvent) {
    const applicableItems = items.filter((item) => {
      if (activeSaleEvent.productIds.length > 0) {
        return activeSaleEvent.productIds.includes(item.productId);
      }
      if (activeSaleEvent.categoryIds.length > 0) {
        return (
          item.categoryId &&
          activeSaleEvent.categoryIds.includes(item.categoryId)
        );
      }
      return true;
    });
    if (applicableItems.length > 0) {
      const saleSubtotal = applicableItems.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0,
      );
      const saleDiscount =
        Math.round((saleSubtotal * activeSaleEvent.discountPct) / 100 * 100) /
        100;
      tryAdd(
        {
          type: "sale",
          name: activeSaleEvent.name,
          discountType: "PERCENTAGE",
          amount: saleDiscount,
        },
        "sale",
        false,
      );
    }
  }

  const sortedCampaigns = [...campaigns]
    .filter((c) => campaignApplies(c, items, subtotal, now))
    .sort((a, b) => b.priority - a.priority);

  for (const c of sortedCampaigns) {
    if (c.discountType === "FREE_SHIPPING") {
      tryAdd(
        {
          type: "campaign",
          name: campaignLabel(c, locale),
          discountType: "FREE_SHIPPING",
          amount: baseShipping,
        },
        c.stackGroup,
        c.stackable,
      );
    } else {
      const amount = campaignAmount(c, subtotal);
      if (amount > 0) {
        tryAdd(
          {
            type: "campaign",
            name: campaignLabel(c, locale),
            discountType: c.discountType,
            amount,
          },
          c.stackGroup,
          c.stackable,
        );
      }
    }
  }

  const applicableAuto = autoDiscounts
    .filter((d) => checkAutoDiscount(d, items, subtotal, customer))
    .sort((a, b) => b.priority - a.priority);

  for (const autoDiscount of applicableAuto) {
    if (autoDiscount.discountType === "FREE_SHIPPING") {
      tryAdd(
        {
          type: "auto",
          name: autoDiscount.name,
          description: autoDiscount.description,
          discountType: "FREE_SHIPPING",
          amount: baseShipping,
        },
        "auto",
        autoDiscount.stackable,
      );
    } else {
      const amount = calculateAutoDiscount(autoDiscount, items, subtotal);
      tryAdd(
        {
          type:
            autoDiscount.condition === "RETURNING_CUSTOMER" ? "loyalty" : "auto",
          name: autoDiscount.name,
          description: autoDiscount.description,
          discountType: autoDiscount.discountType,
          amount,
        },
        "auto",
        autoDiscount.stackable,
      );
    }
  }

  totalDiscount = Math.min(totalDiscount, subtotal);
  const finalSubtotal = subtotal - totalDiscount;
  const finalShipping = Math.max(0, baseShipping - shippingDiscount);
  const finalTotal = finalSubtotal + finalShipping;

  return {
    subtotal,
    discounts,
    totalDiscount,
    shipping: baseShipping,
    shippingDiscount,
    finalSubtotal,
    finalShipping,
    finalTotal,
  };
}