// @ts-nocheck
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { requirePermission } from '@/lib/api-auth'
import { assignCourierSchema, safeValidate } from '@/lib/validations'
import { deliveryCompanyLabel } from '@/lib/delivery'

type RouteCtx = { params: Promise<{ id: string }> }

/** Hand parcel to courier — does NOT record cash collection */
export async function POST(request: NextRequest, context: RouteCtx) {
  const auth = await requirePermission('delivery.manage')
  if (auth instanceof NextResponse) return auth

  const body = await request.json()
  const parsed = safeValidate(assignCourierSchema, body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', issues: parsed.errors }, { status: 400 })
  }

  const { deliveryCompanyId, trackingNumber } = parsed.data!

  const company = await prisma.deliveryCompany.findFirst({
    where: { id: deliveryCompanyId, isActive: true },
  })
  if (!company) {
    return NextResponse.json({ error: 'Delivery company not found or inactive' }, { status: 404 })
  }

  const order = await prisma.order.findUnique({ where: { id: (await context.params).id } })
  if (!order) {
    return NextResponse.json({ error: 'Order not found' }, { status: 404 })
  }

  if (!['CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY'].includes(order.status)) {
    return NextResponse.json(
      { error: 'Order cannot be assigned in its current status' },
      { status: 400 }
    )
  }

  const label = deliveryCompanyLabel(company, 'en')
  const updated = await prisma.order.update({
    where: { id: (await context.params).id },
    data: {
      deliveryCompanyId: company.id,
      deliveryCompany: label,
      trackingNumber: trackingNumber ?? order.trackingNumber,
      status: 'OUT_FOR_DELIVERY',
      sentToDeliveryAt: order.sentToDeliveryAt ?? new Date(),
    },
    include: { deliveryCompanyRef: true, items: true },
  })

  await prisma.orderStatusHistory.create({
    data: {
      orderId: order.id,
      status: 'OUT_FOR_DELIVERY',
      note: `Assigned to ${label}`,
      userId: auth.user.id,
    },
  })

  return NextResponse.json({ order: updated })
}