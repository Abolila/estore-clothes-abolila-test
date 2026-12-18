import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/api-auth";
import { deliveryCompanyUpdateSchema, safeValidate } from "@/lib/validations";

type Ctx = { params: Promise<{ id: string }> };

async function update(request: NextRequest, context: Ctx) {
  const auth = await requirePermission("delivery.manage");
  if (auth instanceof NextResponse) return auth;
  const { id } = await context.params;
  const parsed = safeValidate(deliveryCompanyUpdateSchema, await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Validation failed", issues: parsed.errors }, { status: 400 });
  const exists = await prisma.deliveryCompany.findUnique({ where: { id } });
  if (!exists) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const company = await prisma.deliveryCompany.update({ where: { id }, data: parsed.data! });
  return NextResponse.json({ company: { ...company, fee: Number(company.fee) } });
}
export const PATCH = update;
export const PUT = update;

/** Companies with orders are deactivated instead of deleted so history stays intact. */
export async function DELETE(_req: NextRequest, context: Ctx) {
  const auth = await requirePermission("delivery.manage");
  if (auth instanceof NextResponse) return auth;
  const { id } = await context.params;
  const used = await prisma.order.count({ where: { deliveryCompanyId: id } });
  if (used > 0) {
    await prisma.deliveryCompany.update({ where: { id }, data: { isActive: false } });
    return NextResponse.json({ deactivated: true });
  }
  await prisma.deliveryCompany.delete({ where: { id } });
  return NextResponse.json({ deleted: true });
}
