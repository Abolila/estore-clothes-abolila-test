import { prisma } from "@/lib/prisma";

const SETTING_KEY = "free_shipping_min_order";
const DEFAULT_THRESHOLD = 200;

export async function getFreeShippingThreshold(): Promise<number> {
  const row = await prisma.storeSetting.findUnique({
    where: { key: SETTING_KEY },
  });
  if (!row) return DEFAULT_THRESHOLD;
  const n = parseFloat(row.value);
  return Number.isFinite(n) && n >= 0 ? n : DEFAULT_THRESHOLD;
}

export function qualifiesForFreeShipping(
  subtotal: number,
  threshold: number,
): boolean {
  return subtotal >= threshold;
}