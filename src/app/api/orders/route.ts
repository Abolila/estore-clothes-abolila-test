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
import { getSession } from '@/lib/auth'
import { generateOrderNumber } from '@/lib/utils'

/**
 * GET /api/orders
 * List orders with optional filters
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getSession()
    if (!user || !['ADMIN', 'STAFF'].includes(user.role)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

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
    const data = await request.json()

    // Generate order number
    const orderNumber = generateOrderNumber()

    // Calculate totals
    const subtotal = data.items.reduce(
      (sum: number, item: { price: number; quantity: number }) =>
        sum + item.price * item.quantity,
      0
    )
    const total = subtotal + (data.shippingCost || 0) + (data.tax || 0) - (data.discount || 0)

    // Create order with items
    const order = await prisma.order.create({
      data: {
        orderNumber,
        userId: data.userId,
        status: 'NEW',
        customerName: data.customerName,
        customerEmail: data.customerEmail,
        customerPhone: data.customerPhone,
        shippingAddress: data.shippingAddress,
        shippingCity: data.shippingCity,
        shippingZone: data.shippingZone,
        deliveryCompany: data.deliveryCompany,
        subtotal,
        shippingCost: data.shippingCost || 0,
        tax: data.tax || 0,
        discount: data.discount || 0,
        total,
        paymentMethod: data.paymentMethod || 'COD',
        notes: data.notes,
        expectedDeliveryDate: data.expectedDeliveryDate
          ? new Date(data.expectedDeliveryDate)
          : null,
        items: {
          create: data.items.map(
            (item: {
              productId: string
              variantId?: string
              nameAr: string
              nameEn: string
              nameHe: string
              size?: string
              color?: string
              price: number
              quantity: number
            }) => ({
              productId: item.productId,
              variantId: item.variantId,
              nameAr: item.nameAr,
              nameEn: item.nameEn,
              nameHe: item.nameHe,
              size: item.size,
              color: item.color,
              price: item.price,
              quantity: item.quantity,
              total: item.price * item.quantity,
            })
          ),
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
        sessionId: data.sessionId || 'admin',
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
