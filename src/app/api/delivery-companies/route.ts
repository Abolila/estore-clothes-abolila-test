import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/api-auth";
import { deliveryCompanySchema, safeValidate } from "@/lib/validations";

export async function GET(request: NextRequest) {
  const auth = await requirePermission("delivery.view");
  if (auth instanceof NextResponse) return auth;
  const activeOnly = request.nextUrl.searchParams.get("active") === "true";
  const companies = await prisma.deliveryCompany.findMany({
    where: activeOnly ? { isActive: true } : undefined,
    orderBy: [{ sortOrder: "asc" }, { nameEn: "asc" }],
  });
  return NextResponse.json({ companies: companies.map((c) => ({ ...c, fee: Number(c.fee) })) });
}

export async function POST(request: NextRequest) {
  const auth = await requirePermission("delivery.manage");
  if (auth instanceof NextResponse) return auth;
  const parsed = safeValidate(deliveryCompanySchema, await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Validation failed", issues: parsed.errors }, { status: 400 });
  const d = parsed.data!;
  const company = await prisma.deliveryCompany.create({
    data: { nameAr: d.nameAr, nameEn: d.nameEn, nameHe: d.nameHe ?? "", fee: d.fee, isActive: d.isActive ?? true, notes: d.notes ?? null, sortOrder: d.sortOrder ?? 0 },
  });
  return NextResponse.json({ company: { ...company, fee: Number(company.fee) } }, { status: 201 });
}
