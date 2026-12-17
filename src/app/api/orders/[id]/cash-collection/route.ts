// @ts-nocheck
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { requirePermission } from '@/lib/api-auth'
import { cashCollectionSchema, safeValidate } from '@/lib/validations'

type RouteCtx = { params: Promise<{ id: string }> }

/** Record cash collected from customer (separate from handing parcel to courier) */
export async function POST(request: NextRequest, context: RouteCtx) {
  const auth = await requirePermission('settlements.manage')
  if (auth instanceof NextResponse) return auth

  const body = await request.json()
  const parsed = safeValidate(cashCollectionSchema, body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', issues: parsed.errors }, { status: 400 })
  }

  const order = await prisma.order.findUnique({
    where: { id: (await context.params).id },
    include: { cashCollection: true },
  })
  if (!order) {
    return NextResponse.json({ error: 'Order not found' }, { status: 404 })
  }

  if (order.paymentMethod !== 'COD') {
    return NextResponse.json({ error: 'Only COD orders accept cash collection' }, { status: 400 })
  }

  if (order.cashCollection) {
    return NextResponse.json({ error: 'Cash already recorded for this order' }, { status: 409 })
  }

  const { amount, collectedAt, note } = parsed.data!

  const collection = await prisma.orderCashCollection.create({
    data: {
      orderId: order.id,
      amount,
      collectedAt: collectedAt ? new Date(collectedAt) : new Date(),
      note,
      recordedById: auth.user.id,
    },
  })

  await prisma.order.update({
    where: { id: order.id },
    data: {
      paymentStatus: 'PAID',
      ...(order.status !== 'DELIVERED' && {
        status: 'DELIVERED',
        deliveredAt: new Date(),
      }),
    },
  })

  if (order.status !== 'DELIVERED') {
    await prisma.orderStatusHistory.create({
      data: {
        orderId: order.id,
        status: 'DELIVERED',
        note: 'Marked delivered when cash was recorded',
        userId: auth.user.id,
      },
    })
  }

  return NextResponse.json({ collection }, { status: 201 })
}