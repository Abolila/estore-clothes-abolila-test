import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureDefaultDeliveryZones } from "@/lib/ensure-delivery-zones";

/** Public list of active delivery zones and cities for checkout (rates are admin-editable). */
export async function GET() {
  try {
    await ensureDefaultDeliveryZones();
    const zones = await prisma.deliveryZone.findMany({
      where: { isActive: true },
      include: {
        cities: { where: { isActive: true }, orderBy: { nameEn: "asc" } },
        addressRules: { where: { isActive: true } },
      },
      orderBy: { nameEn: "asc" },
    });
    return NextResponse.json({
      zones: zones.map((z) => ({
        id: z.id,
        slug: z.slug,
        nameAr: z.nameAr,
        nameEn: z.nameEn,
        nameHe: z.nameHe,
        baseRate: z.baseRate,
        estimatedDays: z.estimatedDays,
        cities: z.cities.map((c) => ({
          id: c.id,
          nameAr: c.nameAr,
          nameEn: c.nameEn,
          nameHe: c.nameHe,
          rate: c.rate,
        })),
      })),
    });
  } catch (error) {
    console.error("Delivery zones GET error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}