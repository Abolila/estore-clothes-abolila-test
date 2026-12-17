import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/api-auth";
import { ensureDiscountMatrix } from "@/lib/ensure-discount-matrix";

export async function GET() {
  const auth = await requirePermission("marketing.view");
  if (auth instanceof NextResponse) return auth;
  await ensureDiscountMatrix();
  const rules = await prisma.discountMatrixRule.findMany({
    orderBy: [{ sourceGroup: "asc" }, { targetGroup: "asc" }],
  });
  return NextResponse.json({ rules });
}

export async function PATCH(request: NextRequest) {
  const auth = await requirePermission("marketing.edit");
  if (auth instanceof NextResponse) return auth;
  const body = await request.json();
  const updates = body.rules as Array<{
    id: string;
    allowStack: boolean;
  }>;
  if (!Array.isArray(updates)) {
    return NextResponse.json({ error: "rules array required" }, { status: 400 });
  }
  for (const u of updates) {
    await prisma.discountMatrixRule.update({
      where: { id: u.id },
      data: { allowStack: u.allowStack },
    });
  }
  const rules = await prisma.discountMatrixRule.findMany();
  return NextResponse.json({ rules });
}