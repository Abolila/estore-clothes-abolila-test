import { prisma } from "@/lib/prisma";

/** Placeholder zones — rates stay 0 until admin sets them in the dashboard or API. */
const DEFAULT_ZONES = [
  {
    slug: "west-bank",
    nameAr: "الضفة الغربية",
    nameEn: "West Bank",
    nameHe: "הגדה המערבית",
  },
  {
    slug: "jerusalem",
    nameAr: "القدس",
    nameEn: "Jerusalem",
    nameHe: "ירושלים",
  },
  {
    slug: "israel",
    nameAr: "مناطق أخرى",
    nameEn: "Other areas",
    nameHe: "אזורים נוספים",
  },
] as const;

export async function ensureDefaultDeliveryZones(): Promise<void> {
  const count = await prisma.deliveryZone.count();
  if (count > 0) return;

  for (const z of DEFAULT_ZONES) {
    await prisma.deliveryZone.create({
      data: {
        slug: z.slug,
        nameAr: z.nameAr,
        nameEn: z.nameEn,
        nameHe: z.nameHe,
        baseRate: 0,
        estimatedDays: 3,
        isActive: true,
      },
    });
  }
}