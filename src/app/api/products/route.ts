/**
 * @fileoverview Products API endpoints
 * 
 * GET /api/products - List products with filtering
 * POST /api/products - Create a new product
 * 
 * Query Parameters:
 * - status: Filter by status (ACTIVE, DRAFT, ARCHIVED)
 * - category: Filter by category ID
 * - search: Search in name, SKU, description
 * - lowStock: Filter low stock items
 * - page: Page number (default: 1)
 * - limit: Items per page (default: 20)
 * 
 * @module api/products
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { slugify, generateSKU } from '@/lib/utils'

/**
 * GET /api/products
 * List products with optional filters
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getSession()
    if (!user || !['ADMIN', 'STAFF'].includes(user.role)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const category = searchParams.get('category')
    const search = searchParams.get('search')
    const lowStock = searchParams.get('lowStock') === 'true'
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')

    const where: Record<string, unknown> = {}

    if (status) {
      where.status = status
    }

    if (category) {
      where.categoryId = category
    }

    if (search) {
      where.OR = [
        { nameEn: { contains: search } },
        { nameAr: { contains: search } },
        { nameHe: { contains: search } },
        { sku: { contains: search } },
        { descriptionEn: { contains: search } },
      ]
    }

    if (lowStock) {
      where.variants = {
        some: {
          stock: { lte: 5 },
          isActive: true,
        },
      }
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          category: true,
          images: { orderBy: { sortOrder: 'asc' } },
          variants: { where: { isActive: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.product.count({ where }),
    ])

    return NextResponse.json({
      products,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    })
  } catch (error) {
    console.error('Products GET error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/products
 * Create a new product
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getSession()
    if (!user || !['ADMIN', 'STAFF'].includes(user.role)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const data = await request.json()

    // Generate SKU and slug if not provided
    const sku = data.sku || generateSKU(data.nameEn || data.nameAr || 'product')
    const slug = data.slug || slugify(data.nameEn || data.nameAr || sku)

    // Check for duplicate SKU or slug
    const existing = await prisma.product.findFirst({
      where: {
        OR: [{ sku }, { slug }],
      },
    })

    if (existing) {
      return NextResponse.json(
        { error: 'Product with this SKU or slug already exists' },
        { status: 400 }
      )
    }

    const product = await prisma.product.create({
      data: {
        sku,
        slug,
        nameAr: data.nameAr || '',
        nameEn: data.nameEn || '',
        nameHe: data.nameHe || '',
        descriptionAr: data.descriptionAr,
        descriptionEn: data.descriptionEn,
        descriptionHe: data.descriptionHe,
        price: data.price || 0,
        compareAtPrice: data.compareAtPrice,
        costPrice: data.costPrice,
        categoryId: data.categoryId,
        status: data.status || 'DRAFT',
        isFeatured: data.isFeatured || false,
        tags: data.tags,
        metaTitleAr: data.metaTitleAr,
        metaTitleEn: data.metaTitleEn,
        metaTitleHe: data.metaTitleHe,
        metaDescriptionAr: data.metaDescriptionAr,
        metaDescriptionEn: data.metaDescriptionEn,
        metaDescriptionHe: data.metaDescriptionHe,
      },
      include: {
        category: true,
        images: true,
        variants: true,
      },
    })

    // Log the action
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'CREATE',
        entity: 'Product',
        entityId: product.id,
        newValue: JSON.stringify(product),
      },
    })

    return NextResponse.json({ product }, { status: 201 })
  } catch (error) {
    console.error('Products POST error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
