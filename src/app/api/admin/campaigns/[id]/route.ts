import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/api-auth";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: Ctx) {
  const auth = await requirePermission("marketing.edit");
  if (auth instanceof NextResponse) return auth;
  const { id } = await context.params;
  const body = await request.json();

  const campaign = await prisma.promotionCampaign.update({
    where: { id },
    data: {
      ...(body.nameAr !== undefined && { nameAr: body.nameAr }),
      ...(body.nameEn !== undefined && { nameEn: body.nameEn }),
      ...(body.nameHe !== undefined && { nameHe: body.nameHe }),
      ...(body.kind !== undefined && { kind: body.kind }),
      ...(body.discountType !== undefined && { discountType: body.discountType }),
      ...(body.discountValue !== undefined && { discountValue: body.discountValue }),
      ...(body.minItemCount !== undefined && { minItemCount: body.minItemCount }),
      ...(body.minOrderAmount !== undefined && { minOrderAmount: body.minOrderAmount }),
      ...(body.stackGroup !== undefined && { stackGroup: body.stackGroup }),
      ...(body.stackable !== undefined && { stackable: body.stackable }),
      ...(body.priority !== undefined && { priority: body.priority }),
      ...(body.isActive !== undefined && { isActive: body.isActive }),
      ...(body.startsAt !== undefined && {
        startsAt: body.startsAt ? new Date(body.startsAt) : null,
      }),
      ...(body.endsAt !== undefined && {
        endsAt: body.endsAt ? new Date(body.endsAt) : null,
      }),
    },
  });
  return NextResponse.json({ campaign });
}

export async function DELETE(_request: NextRequest, context: Ctx) {
  const auth = await requirePermission("marketing.edit");
  if (auth instanceof NextResponse) return auth;
  const { id } = await context.params;
  await prisma.promotionCampaign.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}