import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { requirePermission } from '@/lib/api-auth'
import { deliveryCompanySchema, safeValidate } from '@/lib/validations'

export async function GET(request: NextRequest) {
  const auth = await requirePermission('delivery.view')
  if (auth instanceof NextResponse) return auth

  const activeOnly = request.nextUrl.searchParams.get('active') === 'true'

  const companies = await prisma.deliveryCompany.findMany({
    where: activeOnly ? { isActive: true } : undefined,
    orderBy: [{ sortOrder: 'asc' }, { nameEn: 'asc' }],
  })

  return NextResponse.json({ companies })
}

export async function POST(request: NextRequest) {
  const auth = await requirePermission('delivery.manage')
  if (auth instanceof NextResponse) return auth

  const body = await request.json()
  const parsed = safeValidate(deliveryCompanySchema, body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', issues: parsed.errors }, { status: 400 })
  }

  const data = parsed.data!
  const company = await prisma.deliveryCompany.create({
    data: {
      nameAr: data.nameAr,
      nameEn: data.nameEn,
      nameHe: data.nameHe || data.nameEn,
      fee: data.fee,
      isActive: data.isActive ?? true,
      notes: data.notes,
      sortOrder: data.sortOrder ?? 0,
    },
  })

  return NextResponse.json({ company }, { status: 201 })
}