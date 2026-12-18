import { prisma } from "@/lib/prisma";
import { regions } from "@/config/store.config";

/** Creates the configured regions (src/config/store.config.ts) when none exist. Rates/tax are editable in admin. */
export async function ensureDefaultDeliveryZones(): Promise<void> {
  const count = await prisma.deliveryZone.count();
  if (count > 0) return;
  for (const z of regions) {
    await prisma.deliveryZone.create({
      data: {
        slug: z.slug, nameAr: z.name.ar, nameEn: z.name.en, nameHe: z.name.he,
        baseRate: z.baseRate, estimatedDays: z.estimatedDays, taxRate: z.taxRate, isActive: true,
      },
    });
  }
}
