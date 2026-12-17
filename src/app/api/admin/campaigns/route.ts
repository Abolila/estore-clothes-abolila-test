import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/api-auth";

export async function GET() {
  const auth = await requirePermission("marketing.view");
  if (auth instanceof NextResponse) return auth;
  const campaigns = await prisma.promotionCampaign.findMany({
    orderBy: [{ priority: "desc" }, { nameEn: "asc" }],
  });
  return NextResponse.json({ campaigns });
}

export async function POST(request: NextRequest) {
  const auth = await requirePermission("marketing.edit");
  if (auth instanceof NextResponse) return auth;
  const body = await request.json();
  if (!body.slug || !body.nameEn) {
    return NextResponse.json({ error: "slug and nameEn required" }, { status: 400 });
  }
  const campaign = await prisma.promotionCampaign.create({
    data: {
      slug: String(body.slug).toLowerCase().replace(/\s+/g, "-"),
      nameAr: body.nameAr ?? body.nameEn,
      nameEn: body.nameEn,
      nameHe: body.nameHe ?? body.nameEn,
      kind: body.kind ?? "GENERAL",
      discountType: body.discountType ?? "PERCENTAGE",
      discountValue: body.discountValue ?? 0,
      minItemCount: body.minItemCount ?? null,
      minOrderAmount: body.minOrderAmount ?? null,
      stackGroup: body.stackGroup ?? "campaign",
      stackable: body.stackable ?? true,
      priority: body.priority ?? 0,
      isActive: body.isActive ?? false,
      startsAt: body.startsAt ? new Date(body.startsAt) : null,
      endsAt: body.endsAt ? new Date(body.endsAt) : null,
    },
  });
  return NextResponse.json({ campaign }, { status: 201 });
}