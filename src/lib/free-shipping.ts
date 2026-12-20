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