import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { requirePermission } from '@/lib/api-auth'
import { deliveryCompanyUpdateSchema, safeValidate } from '@/lib/validations'

interface RouteParams {
  params: { id: string }
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  const auth = await requirePermission('delivery.manage')
  if (auth instanceof NextResponse) return auth

  const body = await request.json()
  const parsed = safeValidate(deliveryCompanyUpdateSchema, body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', issues: parsed.errors }, { status: 400 })
  }

  const company = await prisma.deliveryCompany.update({
    where: { id: params.id },
    data: parsed.data!,
  })

  return NextResponse.json({ company })
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  const auth = await requirePermission('delivery.manage')
  if (auth instanceof NextResponse) return auth

  const inUse = await prisma.order.count({
    where: { deliveryCompanyId: params.id },
  })
  if (inUse > 0) {
    return NextResponse.json(
      { error: 'Company is linked to orders; deactivate instead.' },
      { status: 409 }
    )
  }

  await prisma.deliveryCompany.delete({ where: { id: params.id } })
  return NextResponse.json({ ok: true })
}