// @ts-nocheck
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

/**
 * GET /api/categories
 * 
 * Fetch all categories with product counts
 * 
 * Query params:
 * - locale: Language code (default: "en")
 * - includeChildren: "true" to include subcategories
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const locale = searchParams.get('locale') || 'en';
    const includeChildren = searchParams.get('includeChildren') === 'true';

    if (includeChildren) {
      const categories = await prisma.category.findMany({
        where: { parentId: null },
        include: {
          translations: { where: { locale } },
          _count: { select: { products: true } },
          children: {
            include: {
              translations: { where: { locale } },
              _count: { select: { products: true } },
            },
          },
        },
        orderBy: { createdAt: 'asc' },
      });

      const formatted = categories.map(cat => ({
        id: cat.id,
        slug: cat.slug,
        name: cat.translations[0]?.name || cat.slug,
        description: cat.translations[0]?.description,
        image: cat.image,
        productCount: cat._count.products,
        children: cat.children.map(child => ({
          id: child.id,
          slug: child.slug,
          name: child.translations[0]?.name || child.slug,
          description: child.translations[0]?.description,
          productCount: child._count.products,
        })),
      }));

      return NextResponse.json({ categories: formatted });
    }

    const categories = await prisma.category.findMany({
      where: { parentId: null },
      include: {
        translations: { where: { locale } },
        _count: { select: { products: true } },
      },
      orderBy: { createdAt: 'asc' },
    });

    const formatted = categories.map(cat => ({
      id: cat.id,
      slug: cat.slug,
      name: cat.translations[0]?.name || cat.slug,
      description: cat.translations[0]?.description,
      image: cat.image,
      productCount: cat._count.products,
    }));

    return NextResponse.json({ categories: formatted });
  } catch (error) {
    console.error('Categories API error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch categories' },
      { status: 500 }
    );
  }
}
