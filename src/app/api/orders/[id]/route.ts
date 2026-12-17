/**
 * @fileoverview Single order API endpoints
 * 
 * GET /api/orders/[id] - Get order details
 * PATCH /api/orders/[id] - Update order
 * 
 * @module api/orders/[id]
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { requirePermission } from '@/lib/api-auth'

interface RouteParams {
  params: { id: string }
}

/**
 * GET /api/orders/[id]
 * Get order details
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const auth = await requirePermission('orders.view')
    if (auth instanceof NextResponse) return auth

    const order = await prisma.order.findUnique({
      where: { id: params.id },
      include: {
        items: {
          include: {
            product: {
              include: {
                images: { orderBy: { sortOrder: 'asc' } },
              },
            },
            variant: true,
          },
        },
        statusHistory: {
          orderBy: { createdAt: 'desc' },
        },
        user: {
          select: { id: true, name: true, email: true, phone: true },
        },
      },
    })

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 })
    }

    return NextResponse.json({ order })
  } catch (error) {
    console.error('Order GET error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/orders/[id]
 * Update order details
 */
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const auth = await requirePermission('orders.update')
    if (auth instanceof NextResponse) return auth
    const { user } = auth

    const data = await request.json()

    const currentOrder = await prisma.order.findUnique({
      where: { id: params.id },
    })

    if (!currentOrder) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 })
    }

    const order = await prisma.order.update({
      where: { id: params.id },
      data: {
        ...(data.customerName !== undefined && { customerName: data.customerName }),
        ...(data.customerPhone !== undefined && { customerPhone: data.customerPhone }),
        ...(data.customerPhoneSecondary !== undefined && {
          customerPhoneSecondary: data.customerPhoneSecondary,
        }),
        ...(data.customerEmail !== undefined && { customerEmail: data.customerEmail }),
        ...(data.shippingAddress !== undefined && { shippingAddress: data.shippingAddress }),
        ...(data.shippingCity !== undefined && { shippingCity: data.shippingCity }),
        ...(data.shippingArea !== undefined && { shippingArea: data.shippingArea }),
        ...(data.shippingZone !== undefined && { shippingZone: data.shippingZone }),
        ...(data.deliveryInstructions !== undefined && {
          deliveryInstructions: data.deliveryInstructions,
        }),
        ...(data.deliveryCompany !== undefined && { deliveryCompany: data.deliveryCompany }),
        ...(data.deliveryCompanyId !== undefined && {
          deliveryCompanyId: data.deliveryCompanyId,
        }),
        ...(data.failedDeliveryReason !== undefined && {
          failedDeliveryReason: data.failedDeliveryReason,
        }),
        ...(data.returnReason !== undefined && { returnReason: data.returnReason }),
        ...(data.trackingNumber !== undefined && { trackingNumber: data.trackingNumber }),
        ...(data.notes !== undefined && { notes: data.notes }),
        ...(data.internalNotes !== undefined && { internalNotes: data.internalNotes }),
        ...(data.expectedDeliveryDate !== undefined && {
          expectedDeliveryDate: data.expectedDeliveryDate
            ? new Date(data.expectedDeliveryDate)
            : null,
        }),
      },
      include: {
        items: {
          include: {
            product: {
              include: {
                images: { where: { isPrimary: true }, take: 1 },
              },
            },
          },
        },
        statusHistory: { orderBy: { createdAt: 'desc' } },
      },
    })

    // Log the action
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'UPDATE',
        entity: 'Order',
        entityId: order.id,
        oldValue: JSON.stringify(currentOrder),
        newValue: JSON.stringify(order),
      },
    })

    return NextResponse.json({ order })
  } catch (error) {
    console.error('Order PATCH error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
