import { prisma } from "@/lib/prisma";
import { brand } from "@/config/store.config";

const SETTING_KEYS = ["free_shipping_threshold", "free_shipping_min_order"] as const;
const DEFAULT_THRESHOLD = brand.freeShippingThreshold;

export async function getFreeShippingThreshold(): Promise<number> {
  const rows = await prisma.storeSetting.findMany({
    where: { key: { in: [...SETTING_KEYS] } },
  });
  const byKey = new Map(rows.map((row) => [row.key, row.value]));
  for (const key of SETTING_KEYS) {
    const raw = byKey.get(key);
    if (raw == null || raw === "") continue;
    const n = parseFloat(raw);
    if (Number.isFinite(n) && n >= 0) return n;
  }
  return DEFAULT_THRESHOLD;
}

export function qualifiesForFreeShipping(
  subtotal: number,
  threshold: number,
): boolean {
  return subtotal >= threshold;
}

export function freeShippingCouponDescription(
  locale: string,
  threshold: number,
): string {
  const amount = Number.isInteger(threshold) ? String(threshold) : threshold.toFixed(2);
  if (locale === "ar") return `شحن مجاني فوق ${amount}₪`;
  if (locale === "he") return `משלוח חינם מעל ₪${amount}`;
  return `Free shipping over ₪${amount}`;
}