/**
 * @fileoverview Single product API endpoints
 * 
 * GET /api/products/[id] - Get product details
 * PATCH /api/products/[id] - Update product
 * DELETE /api/products/[id] - Delete product
 * 
 * @module api/products/[id]
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { requirePermission } from '@/lib/api-auth'

type RouteCtx = { params: Promise<{ id: string }> }

/**
 * GET /api/products/[id]
 * Get product details
 */
export async function GET(request: NextRequest, context: RouteCtx) {
  try {
    const auth = await requirePermission('products.view')
    if (auth instanceof NextResponse) return auth

    const product = await prisma.product.findUnique({
      where: { id: (await context.params).id },
      include: {
        category: true,
        images: { orderBy: { sortOrder: 'asc' } },
        variants: { orderBy: { sku: 'asc' } },
      },
    })

    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 })
    }

    return NextResponse.json({ product })
  } catch (error) {
    console.error('Product GET error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/products/[id]
 * Update product
 */
export async function PATCH(request: NextRequest, context: RouteCtx) {
  try {
    const auth = await requirePermission('products.edit')
    if (auth instanceof NextResponse) return auth
    const { user } = auth

    const data = await request.json()

    // Get current product for audit log
    const currentProduct = await prisma.product.findUnique({
      where: { id: (await context.params).id },
    })

    if (!currentProduct) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 })
    }

    // Update product
    const product = await prisma.product.update({
      where: { id: (await context.params).id },
      data: {
        ...(data.nameAr !== undefined && { nameAr: data.nameAr }),
        ...(data.nameEn !== undefined && { nameEn: data.nameEn }),
        ...(data.nameHe !== undefined && { nameHe: data.nameHe }),
        ...(data.descriptionAr !== undefined && { descriptionAr: data.descriptionAr }),
        ...(data.descriptionEn !== undefined && { descriptionEn: data.descriptionEn }),
        ...(data.descriptionHe !== undefined && { descriptionHe: data.descriptionHe }),
        ...(data.price !== undefined && { price: data.price }),
        ...(data.compareAtPrice !== undefined && { compareAtPrice: data.compareAtPrice }),
        ...(data.costPrice !== undefined && { costPrice: data.costPrice }),
        ...(data.categoryId !== undefined && { categoryId: data.categoryId }),
        ...(data.status !== undefined && { status: data.status }),
        ...(data.isFeatured !== undefined && { isFeatured: data.isFeatured }),
        ...(data.tags !== undefined && { tags: data.tags }),
        ...(data.slug !== undefined && { slug: data.slug }),
        ...(data.metaTitleAr !== undefined && { metaTitleAr: data.metaTitleAr }),
        ...(data.metaTitleEn !== undefined && { metaTitleEn: data.metaTitleEn }),
        ...(data.metaTitleHe !== undefined && { metaTitleHe: data.metaTitleHe }),
        ...(data.metaDescriptionAr !== undefined && { metaDescriptionAr: data.metaDescriptionAr }),
        ...(data.metaDescriptionEn !== undefined && { metaDescriptionEn: data.metaDescriptionEn }),
        ...(data.metaDescriptionHe !== undefined && { metaDescriptionHe: data.metaDescriptionHe }),
      },
      include: {
        category: true,
        images: { orderBy: { sortOrder: 'asc' } },
        variants: true,
      },
    })

    // Log the action
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'UPDATE',
        entityType: 'Product',
        entityId: product.id,
        changes: {
          before: currentProduct,
          after: product,
        },
      },
    })

    return NextResponse.json({ product })
  } catch (error) {
    console.error('Product PATCH error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/products/[id]
 * Delete product
 */
export async function DELETE(request: NextRequest, context: RouteCtx) {
  try {
    const auth = await requirePermission('products.delete')
    if (auth instanceof NextResponse) return auth
    const { user } = auth

    const product = await prisma.product.findUnique({
      where: { id: (await context.params).id },
    })

    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 })
    }

    await prisma.product.delete({
      where: { id: (await context.params).id },
    })

    // Log the action
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'DELETE',
        entityType: 'Product',
        entityId: (await context.params).id,
        changes: { deleted: product },
      },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Product DELETE error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
