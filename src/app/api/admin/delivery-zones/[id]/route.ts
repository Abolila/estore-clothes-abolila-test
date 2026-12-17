import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/api-auth";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: Ctx) {
  const auth = await requirePermission("settings.edit");
  if (auth instanceof NextResponse) return auth;

  const { id } = await context.params;
  const body = await request.json();

  const zone = await prisma.deliveryZone.update({
    where: { id },
    data: {
      ...(body.nameAr !== undefined && { nameAr: body.nameAr }),
      ...(body.nameEn !== undefined && { nameEn: body.nameEn }),
      ...(body.nameHe !== undefined && { nameHe: body.nameHe }),
      ...(body.baseRate !== undefined && { baseRate: body.baseRate }),
      ...(body.estimatedDays !== undefined && { estimatedDays: body.estimatedDays }),
      ...(body.isActive !== undefined && { isActive: body.isActive }),
    },
  });

  if (body.cities && Array.isArray(body.cities)) {
    for (const city of body.cities) {
      if (city.id) {
        await prisma.deliveryCity.update({
          where: { id: city.id },
          data: {
            nameAr: city.nameAr,
            nameEn: city.nameEn,
            nameHe: city.nameHe,
            rate: city.rate,
            isActive: city.isActive ?? true,
          },
        });
      } else if (city.nameEn) {
        await prisma.deliveryCity.create({
          data: {
            zoneId: id,
            nameAr: city.nameAr ?? city.nameEn,
            nameEn: city.nameEn,
            nameHe: city.nameHe ?? city.nameEn,
            rate: city.rate,
            isActive: city.isActive ?? true,
          },
        });
      }
    }
  }

  if (body.addressRules && Array.isArray(body.addressRules)) {
    for (const rule of body.addressRules) {
      if (rule.id) {
        await prisma.deliveryAddressRule.update({
          where: { id: rule.id },
          data: {
            matchType: rule.matchType,
            matchValue: rule.matchValue,
            rate: rule.rate,
            isActive: rule.isActive ?? true,
          },
        });
      } else if (rule.matchValue) {
        await prisma.deliveryAddressRule.create({
          data: {
            zoneId: id,
            matchType: rule.matchType ?? "area_contains",
            matchValue: rule.matchValue,
            rate: rule.rate ?? 0,
            isActive: rule.isActive ?? true,
          },
        });
      }
    }
  }

  const full = await prisma.deliveryZone.findUnique({
    where: { id },
    include: { cities: true, addressRules: true },
  });

  return NextResponse.json({ zone: full });
}