import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

/**
 * GET /api/products/[slug]
 * 
 * Fetch a single product by slug with all details
 * 
 * Query params:
 * - locale: Language code (default: "en")
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const { searchParams } = new URL(request.url);
    const locale = searchParams.get('locale') || 'en';

    const product = await prisma.product.findUnique({
      where: { slug: params.slug },
      include: {
        translations: { where: { locale } },
        images: { orderBy: { position: 'asc' } },
        variants: true,
        category: {
          include: {
            translations: { where: { locale } },
          },
        },
      },
    });

    if (!product) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      );
    }

    const translation = product.translations[0];
    const categoryTranslation = product.category.translations[0];

    const totalStock = product.variants.reduce((sum, v) => sum + v.stock, 0);

    return NextResponse.json({
      id: product.id,
      slug: product.slug,
      name: translation?.name || product.slug,
      description: translation?.description || '',
      price: product.price,
      comparePrice: product.comparePrice,
      images: product.images,
      variants: product.variants,
      category: {
        slug: product.category.slug,
        name: categoryTranslation?.name || product.category.slug,
      },
      totalStock,
      featured: product.featured,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
    });
  } catch (error) {
    console.error('Product API error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch product' },
      { status: 500 }
    );
  }
}
