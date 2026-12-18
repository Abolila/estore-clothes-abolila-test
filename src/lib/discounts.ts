/**
 * Discount Calculation System for ABOLILA Store
 * 
 * This module handles all discount calculations including:
 * - Coupon/promo code validation and application
 * - Automatic discounts (bulk, threshold, category-based)
 * - Sale events (Eid, Black Friday, etc.)
 * - Loyalty discounts (returning customers)
 * 
 * Discount Priority (highest to lowest):
 * 1. Coupon codes (user-entered, one per order)
 * 2. Sale events (time-limited promotions)
 * 3. Automatic discounts (always-on rules)
 * 4. Loyalty discounts (returning customer benefits)
 * 
 * Note: By default, discounts don't stack. Only stackable auto-discounts
 * can combine. Coupon codes are exclusive.
 */

export type DiscountType = "PERCENTAGE" | "FIXED_AMOUNT" | "FREE_SHIPPING";

export interface CartItem {
  variantId: string;
  productId: string;
  categoryId?: string;
  price: number;
  quantity: number;
  name: string;
}

export interface Coupon {
  id: string;
  code: string;
  description?: string;
  discountType: DiscountType;
  discountValue: number;
  minOrderAmount?: number;
  maxDiscount?: number;
  usageLimit?: number;
  usageLimitPerUser?: number;
  usedCount: number;
  categoryIds: string[];
  productIds: string[];
  firstOrderOnly: boolean;
  status: "ACTIVE" | "EXPIRED" | "DISABLED";
  startsAt: Date;
  expiresAt?: Date;
}

export interface AutoDiscount {
  id: string;
  name: string;
  description?: string;
  discountType: DiscountType;
  discountValue: number;
  condition: AutoDiscountCondition;
  conditionValue?: number;
  categoryIds: string[];
  priority: number;
  stackable: boolean;
  isActive: boolean;
  startsAt: Date;
  endsAt?: Date;
}

export type AutoDiscountCondition =
  | "MIN_QUANTITY"      // Buy X+ items
  | "MIN_CART_VALUE"    // Spend X+ amount
  | "CATEGORY_ITEMS"    // Items from specific category
  | "RETURNING_CUSTOMER"// Has previous orders
  | "FIRST_ORDER";      // First time customer

export interface SaleEvent {
  id: string;
  slug: string;
  name: string;
  discountPct: number;
  categoryIds: string[];
  productIds: string[];
  isActive: boolean;
  startsAt: Date;
  endsAt: Date;
}

export interface DiscountResult {
  type: "coupon" | "auto" | "sale" | "loyalty" | "campaign";
  name: string;
  description?: string;
  discountType: DiscountType;
  amount: number;
  code?: string;
}

export interface DiscountCalculation {
  subtotal: number;
  discounts: DiscountResult[];
  totalDiscount: number;
  shipping: number;
  shippingDiscount: number;
  finalSubtotal: number;
  finalShipping: number;
  finalTotal: number;
}

export interface CustomerContext {
  userId?: string;
  sessionId: string;
  orderCount: number;
  isFirstOrder: boolean;
  birthday?: Date;
  couponUsageCount: Map<string, number>;
}

/**
 * Pre-configured sale events that can be activated from admin
 */
export const PRESET_SALE_EVENTS = [
  {
    slug: "eid-al-fitr",
    nameAr: "عيد الفطر",
    nameHe: "עיד אל-פיטר",
    nameEn: "Eid al-Fitr Sale",
    descAr: "خصومات حصرية بمناسبة عيد الفطر المبارك",
    descHe: "הנחות בלעדיות לכבוד עיד אל-פיטר",
    descEn: "Exclusive discounts for Eid al-Fitr",
  },
  {
    slug: "eid-al-adha",
    nameAr: "عيد الأضحى",
    nameHe: "עיד אל-אדחא",
    nameEn: "Eid al-Adha Sale",
    descAr: "تخفيضات عيد الأضحى المبارك",
    descHe: "הנחות עיד אל-אדחא",
    descEn: "Eid al-Adha special offers",
  },
  {
    slug: "black-friday",
    nameAr: "الجمعة السوداء",
    nameHe: "בלאק פריידיי",
    nameEn: "Black Friday",
    descAr: "أكبر تخفيضات العام",
    descHe: "ההנחות הגדולות ביותר בשנה",
    descEn: "Biggest sale of the year",
  },
  {
    slug: "mothers-day",
    nameAr: "عيد الأم",
    nameHe: "יום האם",
    nameEn: "Mother's Day",
    descAr: "هدايا مميزة للأمهات",
    descHe: "מתנות מיוחדות לאמא",
    descEn: "Special gifts for mothers",
  },
  {
    slug: "back-to-school",
    nameAr: "العودة للمدارس",
    nameHe: "חזרה לבית הספר",
    nameEn: "Back to School",
    descAr: "جهز أطفالك للعام الدراسي الجديد",
    descHe: "הכינו את הילדים לשנת הלימודים",
    descEn: "Get ready for the new school year",
  },
] as const;

/**
 * Default automatic discount rules
 * These can be customized from admin panel
 */
export const DEFAULT_AUTO_DISCOUNTS: Omit<AutoDiscount, "id">[] = [
  {
    name: "Bulk Discount",
    description: "Buy 3 or more items, get 10% off",
    discountType: "PERCENTAGE",
    discountValue: 10,
    condition: "MIN_QUANTITY",
    conditionValue: 3,
    categoryIds: [],
    priority: 10,
    stackable: false,
    isActive: true,
    startsAt: new Date(),
  },
  {
    name: "Free Shipping",
    description: "Free shipping on orders over ₪200",
    discountType: "FREE_SHIPPING",
    discountValue: 0,
    condition: "MIN_CART_VALUE",
    conditionValue: 200,
    categoryIds: [],
    priority: 5,
    stackable: true,
    isActive: true,
    startsAt: new Date(),
  },
  {
    name: "Returning Customer",
    description: "5% off for returning customers",
    discountType: "PERCENTAGE",
    discountValue: 5,
    condition: "RETURNING_CUSTOMER",
    conditionValue: undefined,
    categoryIds: [],
    priority: 1,
    stackable: true,
    isActive: true,
    startsAt: new Date(),
  },
];

/**
 * Validates a coupon code against current cart and customer context
 */
export function validateCoupon(
  coupon: Coupon,
  items: CartItem[],
  subtotal: number,
  customer: CustomerContext
): { valid: boolean; error?: string } {
  const now = new Date();

  if (coupon.status !== "ACTIVE") {
    return { valid: false, error: "COUPON_INACTIVE" };
  }

  if (coupon.startsAt > now) {
    return { valid: false, error: "COUPON_NOT_STARTED" };
  }

  if (coupon.expiresAt && coupon.expiresAt < now) {
    return { valid: false, error: "COUPON_EXPIRED" };
  }

  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, error: "COUPON_LIMIT_REACHED" };
  }

  if (coupon.usageLimitPerUser && customer.userId) {
    const userUsage = customer.couponUsageCount.get(coupon.id) || 0;
    if (userUsage >= coupon.usageLimitPerUser) {
      return { valid: false, error: "COUPON_USER_LIMIT_REACHED" };
    }
  }

  if (coupon.minOrderAmount && subtotal < coupon.minOrderAmount) {
    return { valid: false, error: "COUPON_MIN_ORDER_NOT_MET" };
  }

  if (coupon.firstOrderOnly && !customer.isFirstOrder) {
    return { valid: false, error: "COUPON_FIRST_ORDER_ONLY" };
  }

  if (coupon.categoryIds.length > 0) {
    const hasMatchingCategory = items.some(
      (item) => item.categoryId && coupon.categoryIds.includes(item.categoryId)
    );
    if (!hasMatchingCategory) {
      return { valid: false, error: "COUPON_CATEGORY_MISMATCH" };
    }
  }

  if (coupon.productIds.length > 0) {
    const hasMatchingProduct = items.some((item) =>
      coupon.productIds.includes(item.productId)
    );
    if (!hasMatchingProduct) {
      return { valid: false, error: "COUPON_PRODUCT_MISMATCH" };
    }
  }

  return { valid: true };
}

/**
 * Calculates discount amount from a coupon
 */
export function calculateCouponDiscount(
  coupon: Coupon,
  items: CartItem[],
  subtotal: number
): number {
  let applicableAmount = subtotal;

  if (coupon.categoryIds.length > 0 || coupon.productIds.length > 0) {
    applicableAmount = items
      .filter((item) => {
        if (coupon.productIds.length > 0) {
          return coupon.productIds.includes(item.productId);
        }
        if (coupon.categoryIds.length > 0) {
          return item.categoryId && coupon.categoryIds.includes(item.categoryId);
        }
        return true;
      })
      .reduce((sum, item) => sum + item.price * item.quantity, 0);
  }

  let discount = 0;

  switch (coupon.discountType) {
    case "PERCENTAGE":
      discount = (applicableAmount * coupon.discountValue) / 100;
      break;
    case "FIXED_AMOUNT":
      discount = Math.min(coupon.discountValue, applicableAmount);
      break;
    case "FREE_SHIPPING":
      return 0;
  }

  if (coupon.maxDiscount) {
    discount = Math.min(discount, coupon.maxDiscount);
  }

  return Math.round(discount * 100) / 100;
}

/**
 * Checks if an auto discount applies to the current cart
 */
export function checkAutoDiscount(
  discount: AutoDiscount,
  items: CartItem[],
  subtotal: number,
  customer: CustomerContext
): boolean {
  const now = new Date();

  if (!discount.isActive) return false;
  if (discount.startsAt > now) return false;
  if (discount.endsAt && discount.endsAt < now) return false;

  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);

  switch (discount.condition) {
    case "MIN_QUANTITY":
      return totalQuantity >= (discount.conditionValue || 0);

    case "MIN_CART_VALUE":
      return subtotal >= (discount.conditionValue || 0);

    case "CATEGORY_ITEMS":
      if (discount.categoryIds.length === 0) return false;
      return items.some(
        (item) =>
          item.categoryId && discount.categoryIds.includes(item.categoryId)
      );

    case "RETURNING_CUSTOMER":
      return customer.orderCount > 0;

    case "FIRST_ORDER":
      return customer.isFirstOrder;

    default:
      return false;
  }
}

/**
 * Calculates discount amount from an auto discount
 */
export function calculateAutoDiscount(
  discount: AutoDiscount,
  items: CartItem[],
  subtotal: number
): number {
  let applicableAmount = subtotal;

  if (discount.categoryIds.length > 0) {
    applicableAmount = items
      .filter(
        (item) =>
          item.categoryId && discount.categoryIds.includes(item.categoryId)
      )
      .reduce((sum, item) => sum + item.price * item.quantity, 0);
  }

  switch (discount.discountType) {
    case "PERCENTAGE":
      return Math.round((applicableAmount * discount.discountValue) / 100 * 100) / 100;
    case "FIXED_AMOUNT":
      return Math.min(discount.discountValue, applicableAmount);
    case "FREE_SHIPPING":
      return 0;
  }
}

/**
 * Main discount calculation function
 * Combines all discount types and returns final amounts
 */
export function calculateDiscounts(
  items: CartItem[],
  baseShipping: number,
  customer: CustomerContext,
  coupon?: Coupon | null,
  autoDiscounts: AutoDiscount[] = [],
  activeSaleEvent?: SaleEvent | null
): DiscountCalculation {
  const subtotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const discounts: DiscountResult[] = [];
  let totalDiscount = 0;
  let shippingDiscount = 0;

  if (coupon) {
    const validation = validateCoupon(coupon, items, subtotal, customer);
    if (validation.valid) {
      if (coupon.discountType === "FREE_SHIPPING") {
        shippingDiscount = baseShipping;
        discounts.push({
          type: "coupon",
          name: coupon.description || coupon.code,
          discountType: "FREE_SHIPPING",
          amount: baseShipping,
          code: coupon.code,
        });
      } else {
        const amount = calculateCouponDiscount(coupon, items, subtotal);
        totalDiscount += amount;
        discounts.push({
          type: "coupon",
          name: coupon.description || coupon.code,
          discountType: coupon.discountType,
          amount,
          code: coupon.code,
        });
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
        0
      );
      const saleDiscount =
        Math.round((saleSubtotal * activeSaleEvent.discountPct) / 100 * 100) / 100;
      totalDiscount += saleDiscount;
      discounts.push({
        type: "sale",
        name: activeSaleEvent.name,
        discountType: "PERCENTAGE",
        amount: saleDiscount,
      });
    }
  }

  const applicableAutoDiscounts = autoDiscounts
    .filter((d) => checkAutoDiscount(d, items, subtotal, customer))
    .sort((a, b) => b.priority - a.priority);

  let appliedNonStackable = discounts.length > 0;

  for (const autoDiscount of applicableAutoDiscounts) {
    if (!autoDiscount.stackable && appliedNonStackable) {
      continue;
    }

    if (autoDiscount.discountType === "FREE_SHIPPING") {
      if (shippingDiscount < baseShipping) {
        shippingDiscount = baseShipping;
        discounts.push({
          type: "auto",
          name: autoDiscount.name,
          description: autoDiscount.description,
          discountType: "FREE_SHIPPING",
          amount: baseShipping,
        });
      }
    } else {
      const amount = calculateAutoDiscount(autoDiscount, items, subtotal);
      totalDiscount += amount;
      discounts.push({
        type: autoDiscount.condition === "RETURNING_CUSTOMER" ? "loyalty" : "auto",
        name: autoDiscount.name,
        description: autoDiscount.description,
        discountType: autoDiscount.discountType,
        amount,
      });

      if (!autoDiscount.stackable) {
        appliedNonStackable = true;
      }
    }
  }

  totalDiscount = Math.min(totalDiscount, subtotal);
  const finalSubtotal = subtotal - totalDiscount;
  const finalShipping = baseShipping - shippingDiscount;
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

/**
 * Error messages for coupon validation failures
 */
export function getCouponErrorMessage(
  error: string,
  locale: string
): string {
  const messages: Record<string, Record<string, string>> = {
    COUPON_INACTIVE: {
      ar: "كود الخصم غير نشط",
      he: "קוד ההנחה לא פעיל",
      en: "This coupon is not active",
    },
    COUPON_NOT_STARTED: {
      ar: "كود الخصم لم يبدأ بعد",
      he: "קוד ההנחה עדיין לא התחיל",
      en: "This coupon hasn't started yet",
    },
    COUPON_EXPIRED: {
      ar: "انتهت صلاحية كود الخصم",
      he: "פג תוקף קוד ההנחה",
      en: "This coupon has expired",
    },
    COUPON_LIMIT_REACHED: {
      ar: "تم استخدام كود الخصم بالكامل",
      he: "קוד ההנחה מוצה",
      en: "This coupon has reached its usage limit",
    },
    COUPON_USER_LIMIT_REACHED: {
      ar: "لقد استخدمت هذا الكود من قبل",
      he: "כבר השתמשת בקוד זה",
      en: "You've already used this coupon",
    },
    COUPON_MIN_ORDER_NOT_MET: {
      ar: "الحد الأدنى للطلب غير مستوفى",
      he: "לא הגעת לסכום המינימום להזמנה",
      en: "Minimum order amount not met",
    },
    COUPON_FIRST_ORDER_ONLY: {
      ar: "هذا الكود للطلب الأول فقط",
      he: "קוד זה להזמנה ראשונה בלבד",
      en: "This coupon is for first orders only",
    },
    COUPON_CATEGORY_MISMATCH: {
      ar: "الكود لا ينطبق على منتجات سلتك",
      he: "הקוד לא חל על המוצרים בעגלה שלך",
      en: "Coupon doesn't apply to items in your cart",
    },
    COUPON_PRODUCT_MISMATCH: {
      ar: "الكود لا ينطبق على منتجات سلتك",
      he: "הקוד לא חל על המוצרים בעגלה שלך",
      en: "Coupon doesn't apply to items in your cart",
    },
    COUPON_NOT_FOUND: {
      ar: "كود الخصم غير صحيح",
      he: "קוד ההנחה לא נמצא",
      en: "Coupon code not found",
    },
  };

  return messages[error]?.[locale] || messages[error]?.en || error;
}
