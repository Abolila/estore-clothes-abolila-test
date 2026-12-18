/**
 * POST /api/products/[id]/duplicate
 * Creates a DRAFT copy (translations, images, variants with fresh SKUs and stock 0).
 */
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { requirePermission } from '@/lib/api-auth'
import { generateSKU, slugify } from '@/lib/utils'

type RouteCtx = { params: Promise<{ id: string }> }

const COPY_SUFFIX: Record<string, string> = { ar: ' (نسخة)', en: ' (Copy)', he: ' (עותק)' }

export async function POST(_request: NextRequest, context: RouteCtx) {
  try {
    const auth = await requirePermission('products.create')
    if (auth instanceof NextResponse) return auth
    const { user } = auth

    const { id } = await context.params
    const original = await prisma.product.findUnique({
      where: { id },
      include: { translations: true, images: true, variants: true, attributeValues: true },
    })
    if (!original) return NextResponse.json({ error: 'Product not found' }, { status: 404 })

    const duplicate = await prisma.product.create({
      data: {
        slug: slugify(`${original.slug}-copy-${Date.now()}`),
        price: original.price,
        comparePrice: original.comparePrice,
        categoryId: original.categoryId,
        status: 'DRAFT',
        featured: false,
        outfitSlot: original.outfitSlot,
        gender: original.gender,
        styleTags: original.styleTags,
        occasionTags: original.occasionTags,
        translations: {
          create: original.translations.map((t) => ({
            locale: t.locale,
            name: t.name + (COPY_SUFFIX[t.locale] ?? ' (Copy)'),
            description: t.description,
          })),
        },
        images: {
          create: original.images.map((img) => ({ url: img.url, alt: img.alt, position: img.position, sortOrder: img.sortOrder })),
        },
        variants: {
          create: original.variants.map((v) => ({
            sku: generateSKU(v.sku), size: v.size, color: v.color, colorHex: v.colorHex, images: v.images, stock: 0,
          })),
        },
        attributeValues: { create: original.attributeValues.map((a) => ({ fieldKey: a.fieldKey, value: a.value })) },
      },
      include: { category: true, images: true, variants: true, translations: true },
    })

    await prisma.auditLog.create({
      data: { userId: user.id, action: 'CREATE', entityType: 'Product', entityId: duplicate.id, changes: { duplicatedFrom: original.id } },
    })
    return NextResponse.json({ product: duplicate }, { status: 201 })
  } catch (error) {
    console.error('Product duplicate error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
