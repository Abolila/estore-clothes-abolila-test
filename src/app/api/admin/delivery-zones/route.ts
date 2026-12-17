import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/api-auth";

export async function GET() {
  const auth = await requirePermission("settings.view");
  if (auth instanceof NextResponse) return auth;

  const zones = await prisma.deliveryZone.findMany({
    include: {
      cities: true,
      addressRules: true,
    },
    orderBy: { nameEn: "asc" },
  });
  return NextResponse.json({ zones });
}

export async function POST(request: NextRequest) {
  const auth = await requirePermission("settings.edit");
  if (auth instanceof NextResponse) return auth;

  const body = await request.json();
  const zone = await prisma.deliveryZone.create({
    data: {
      slug: body.slug,
      nameAr: body.nameAr,
      nameEn: body.nameEn,
      nameHe: body.nameHe,
      baseRate: body.baseRate ?? 0,
      estimatedDays: body.estimatedDays ?? 3,
      isActive: body.isActive ?? true,
    },
  });
  return NextResponse.json({ zone }, { status: 201 });
}