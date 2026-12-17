import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { requirePermission } from '@/lib/api-auth'
import { courierSettlementSchema, safeValidate } from '@/lib/validations'

export async function GET() {
  const auth = await requirePermission('settlements.view')
  if (auth instanceof NextResponse) return auth

  const settlements = await prisma.courierSettlement.findMany({
    include: {
      deliveryCompany: true,
      lines: { include: { order: { select: { orderNumber: true, total: true } } } },
    },
    orderBy: { createdAt: 'desc' },
  })

  return NextResponse.json({ settlements })
}

export async function POST(request: NextRequest) {
  const auth = await requirePermission('settlements.manage')
  if (auth instanceof NextResponse) return auth

  const body = await request.json()
  const parsed = safeValidate(courierSettlementSchema, body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', issues: parsed.errors }, { status: 400 })
  }

  const {
    deliveryCompanyId,
    periodStart,
    periodEnd,
    receivedAmount,
    note,
    orderIds,
  } = parsed.data!

  const company = await prisma.deliveryCompany.findUnique({
    where: { id: deliveryCompanyId },
  })
  if (!company) {
    return NextResponse.json({ error: 'Company not found' }, { status: 404 })
  }

  const orders = orderIds?.length
    ? await prisma.order.findMany({
        where: {
          id: { in: orderIds },
          deliveryCompanyId,
          cashCollection: { isNot: null },
        },
        include: { cashCollection: true },
      })
    : []

  const expectedAmount = orders.reduce(
    (sum, o) => sum + (o.cashCollection?.amount ?? o.total),
    0
  )

  const settlement = await prisma.courierSettlement.create({
    data: {
      deliveryCompanyId,
      periodStart: periodStart ? new Date(periodStart) : null,
      periodEnd: periodEnd ? new Date(periodEnd) : null,
      expectedAmount,
      receivedAmount: receivedAmount ?? 0,
      status: receivedAmount && receivedAmount >= expectedAmount ? 'SETTLED' : 'OPEN',
      note,
      settledAt:
        receivedAmount && receivedAmount >= expectedAmount ? new Date() : null,
      createdById: auth.user.id,
      lines: {
        create: orders.map((o) => ({
          orderId: o.id,
          amount: o.cashCollection?.amount ?? o.total,
        })),
      },
    },
    include: { deliveryCompany: true, lines: true },
  })

  return NextResponse.json({ settlement }, { status: 201 })
}