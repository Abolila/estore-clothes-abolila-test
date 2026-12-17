/**
 * @fileoverview Orders API endpoints
 * 
 * GET /api/orders - List orders with filtering
 * POST /api/orders - Create a new order
 * 
 * Query Parameters:
 * - status: Filter by status
 * - search: Search by order number or phone
 * - dateFrom: Filter by start date
 * - dateTo: Filter by end date
 * - page: Page number (default: 1)
 * - limit: Items per page (default: 20)
 * 
 * @module api/orders
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { requirePermission } from '@/lib/api-auth'
import { generateOrderNumber } from '@/lib/utils'
import { orderSchema, safeValidate } from '@/lib/validations'

/**
 * GET /api/orders
 * List orders with optional filters
 */
export async function GET(request: NextRequest) {
  try {
    const auth = await requirePermission('orders.view')
    if (auth instanceof NextResponse) return auth

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const search = searchParams.get('search')
    const dateFrom = searchParams.get('dateFrom')
    const dateTo = searchParams.get('dateTo')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')

    const where: Record<string, unknown> = {}

    if (status && status !== 'ALL') {
      where.status = status
    }

    if (search) {
      where.OR = [
        { orderNumber: { contains: search } },
        { customerPhone: { contains: search } },
        { customerName: { contains: search } },
      ]
    }

    if (dateFrom || dateTo) {
      where.createdAt = {}
      if (dateFrom) {
        (where.createdAt as Record<string, Date>).gte = new Date(dateFrom)
      }
      if (dateTo) {
        const endDate = new Date(dateTo)
        endDate.setHours(23, 59, 59, 999)
        ;(where.createdAt as Record<string, Date>).lte = endDate
      }
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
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
          cashCollection: true,
          deliveryCompanyRef: true,
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.order.count({ where }),
    ])

    return NextResponse.json({
      orders,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    })
  } catch (error) {
    console.error('Orders GET error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/orders
 * Create a new order
 */
export async function POST(request: NextRequest) {
  try {
    const raw = await request.json()
    const parsed = safeValidate(orderSchema, raw)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', issues: parsed.errors },
        { status: 400 }
      )
    }
    const data = parsed.data!

    // Generate order number
    const orderNumber = generateOrderNumber()

    // Calculate totals
    const subtotal = data.items.reduce(
      (sum: number, item: { price: number; quantity: number }) =>
        sum + item.price * item.quantity,
      0
    )
    const shippingCost = data.shippingCost ?? 0
    const tax = data.tax ?? 0
    const discount = data.discount ?? 0
    const total = subtotal + shippingCost + tax - discount

    // Create order with items
    const order = await prisma.order.create({
      data: {
        orderNumber,
        userId: raw.userId,
        status: 'NEW',
        customerName: data.customerName,
        customerEmail: data.customerEmail,
        customerPhone: data.customerPhone,
        customerPhoneSecondary: data.customerPhoneSecondary,
        shippingAddress: data.shippingAddress,
        shippingCity: data.shippingCity,
        shippingArea: data.shippingArea,
        shippingZone: data.shippingZone,
        deliveryInstructions: data.deliveryInstructions,
        deliveryCompany: data.deliveryCompany,
        deliveryCompanyId: data.deliveryCompanyId,
        subtotal,
        shippingCost,
        tax,
        discount,
        total,
        paymentMethod: 'COD',
        notes: data.notes,
        expectedDeliveryDate: data.expectedDeliveryDate
          ? new Date(data.expectedDeliveryDate)
          : null,
        items: {
          create: data.items.map((item) => ({
              productId: item.productId,
              variantId: item.variantId ?? undefined,
              nameAr: item.nameAr,
              nameEn: item.nameEn,
              nameHe: item.nameHe || item.nameEn,
              size: item.size ?? undefined,
              color: item.color ?? undefined,
              price: item.price,
              quantity: item.quantity,
              total: item.price * item.quantity,
            })),
        },
        statusHistory: {
          create: {
            status: 'NEW',
            note: 'Order created',
          },
        },
      },
      include: {
        items: true,
        statusHistory: true,
      },
    })

    // Update stock for each variant
    for (const item of data.items) {
      if (item.variantId) {
        await prisma.productVariant.update({
          where: { id: item.variantId },
          data: {
            stock: { decrement: item.quantity },
          },
        })

        // Log stock change
        await prisma.stockLog.create({
          data: {
            variantId: item.variantId,
            quantity: -item.quantity,
            reason: 'SALE',
            note: `Order ${orderNumber}`,
          },
        })
      }
    }

    // Log activity
    await prisma.activityLog.create({
      data: {
        sessionId: raw.sessionId || 'checkout',
        action: 'complete_order',
        orderId: order.id,
        metadata: JSON.stringify({ orderNumber, total }),
      },
    })

    return NextResponse.json({ order }, { status: 201 })
  } catch (error) {
    console.error('Orders POST error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
