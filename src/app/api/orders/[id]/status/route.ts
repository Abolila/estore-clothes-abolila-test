/**
 * @fileoverview Order status update API endpoint
 * 
 * PATCH /api/orders/[id]/status
 * Update order status with workflow validation
 * 
 * Request body:
 * - status: New status (required)
 * - note: Optional note for the status change
 * 
 * @module api/orders/[id]/status
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { requirePermission } from '@/lib/api-auth'

type RouteCtx = { params: Promise<{ id: string }> }

/**
 * Valid status transitions
 */
const STATUS_TRANSITIONS: Record<string, string[]> = {
  // PENDING is the default status of every new order (NEW kept as an alias).
  PENDING: ['CONFIRMED', 'CANCELLED'],
  NEW: ['CONFIRMED', 'CANCELLED'],
  // Legacy statuses still present in older databases
  PROCESSING: ['PREPARING', 'OUT_FOR_DELIVERY', 'CANCELLED'],
  SHIPPED: ['DELIVERED', 'RETURNED', 'CANCELLED'],
  CONFIRMED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['OUT_FOR_DELIVERY', 'CANCELLED'],
  OUT_FOR_DELIVERY: ['DELIVERED', 'CANCELLED', 'RETURNED'],
  DELIVERED: ['RETURNED'],
  CANCELLED: [],
  RETURNED: [],
}

/**
 * PATCH /api/orders/[id]/status
 * Update order status
 */
export async function PATCH(request: NextRequest, context: RouteCtx) {
  try {
    const auth = await requirePermission('orders.update')
    if (auth instanceof NextResponse) return auth
    const { user } = auth

    const { status, note, failedDeliveryReason, returnReason } = await request.json()

    if (!status) {
      return NextResponse.json(
        { error: 'Status is required' },
        { status: 400 }
      )
    }

    // Get current order
    const currentOrder = await prisma.order.findUnique({
      where: { id: (await context.params).id },
    })

    if (!currentOrder) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 })
    }

    // Validate status transition
    const allowedTransitions = STATUS_TRANSITIONS[currentOrder.status] || []
    if (!allowedTransitions.includes(status)) {
      return NextResponse.json(
        {
          error: `Cannot change status from ${currentOrder.status} to ${status}`,
        },
        { status: 400 }
      )
    }

    // Prepare update data
    const updateData: Record<string, unknown> = { status }

    // Set timestamps based on status
    if (status === 'OUT_FOR_DELIVERY') {
      updateData.sentToDeliveryAt = new Date()
    } else if (status === 'DELIVERED') {
      updateData.deliveredAt = new Date()
      // Cash collection is recorded separately — do not auto-mark PAID
    } else if (status === 'CANCELLED') {
      updateData.cancelReason = note || 'No reason provided'
    } else if (status === 'RETURNED') {
      if (returnReason) updateData.returnReason = returnReason
      if (failedDeliveryReason) updateData.failedDeliveryReason = failedDeliveryReason
    }

    // Update order
    const order = await prisma.order.update({
      where: { id: (await context.params).id },
      data: updateData,
      include: {
        items: true,
        statusHistory: { orderBy: { createdAt: 'desc' } },
      },
    })

    // Add status history entry
    await prisma.orderStatusHistory.create({
      data: {
        orderId: (await context.params).id,
        status,
        note,
        userId: user.id,
      },
    })

    // If cancelled, restore stock
    if (status === 'CANCELLED') {
      for (const item of order.items) {
        if (item.productVariantId) {
          await prisma.productVariant.update({
            where: { id: item.productVariantId },
            data: {
              stock: { increment: item.quantity },
            },
          })

          await prisma.stockLog.create({
            data: {
              variantId: item.productVariantId,
              quantity: item.quantity,
              reason: 'RETURN',
              note: `Order ${order.orderNumber} cancelled`,
            },
          })
        }
      }
    }

    // Log the action
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'STATUS_CHANGE',
        entityType: 'Order',
        entityId: order.id,
        changes: { from: currentOrder.status, to: status, note: note ?? null },
      },
    })

    // Activity log only has a cancel_order action; other transitions are covered by the audit log above.
    if (status === 'CANCELLED') {
      await prisma.activityLog.create({
        data: {
          sessionId: 'admin',
          action: 'cancel_order',
          orderId: order.id,
          metadata: { from: currentOrder.status, to: status, note: note ?? null },
        },
      })
    }

    return NextResponse.json({ order })
  } catch (error) {
    console.error('Order status PATCH error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
