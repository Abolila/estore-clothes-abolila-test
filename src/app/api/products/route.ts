import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { normalizeArabic } from '@/lib/utils';

/**
 * GET /api/products
 * 
 * Fetch products with filtering, search, and pagination
 * 
 * Query params:
 * - search: Search term (supports Arabic)
 * - category: Category slug
 * - minPrice: Minimum price
 * - maxPrice: Maximum price
 * - size: Comma-separated sizes
 * - color: Comma-separated colors
 * - inStock: "true" to show only in-stock items
 * - ids: Comma-separated product IDs
 * - locale: Language code (default: "en")
 * - page: Page number (default: 1)
 * - limit: Items per page (default: 12)
 * - sort: "newest" | "price-asc" | "price-desc"
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    const search = searchParams.get('search') || '';
    const category = searchParams.get('category');
    const minPrice = searchParams.get('minPrice');
    const maxPrice = searchParams.get('maxPrice');
    const size = searchParams.get('size');
    const color = searchParams.get('color');
    const inStock = searchParams.get('inStock') === 'true';
    const ids = searchParams.get('ids');
    const locale = searchParams.get('locale') || 'en';
    const page = Number(searchParams.get('page')) || 1;
    const limit = Math.min(Number(searchParams.get('limit')) || 12, 50);
    const sort = searchParams.get('sort') || 'newest';

    const skip = (page - 1) * limit;

    const where: any = { active: true };

    if (ids) {
      where.id = { in: ids.split(',') };
    }

    if (category) {
      const cat = await prisma.category.findUnique({ where: { slug: category } });
      if (cat) {
        where.categoryId = cat.id;
      }
    }

    if (minPrice || maxPrice) {
      where.price = {};
      if (minPrice) where.price.gte = Number(minPrice);
      if (maxPrice) where.price.lte = Number(maxPrice);
    }

    if (size) {
      where.variants = {
        some: {
          size: { in: size.split(',') },
          ...(inStock ? { stock: { gt: 0 } } : {}),
        },
      };
    }

    if (color) {
      where.variants = {
        ...where.variants,
        some: {
          ...where.variants?.some,
          color: { in: color.split(',') },
        },
      };
    }

    if (inStock && !size) {
      where.variants = { some: { stock: { gt: 0 } } };
    }

    let orderBy: any = { createdAt: 'desc' };
    switch (sort) {
      case 'price-asc':
        orderBy = { price: 'asc' };
        break;
      case 'price-desc':
        orderBy = { price: 'desc' };
        break;
    }

    let products = await prisma.product.findMany({
      where,
      include: {
        translations: { where: { locale } },
        images: { orderBy: { position: 'asc' }, take: 2 },
        variants: true,
        category: {
          include: { translations: { where: { locale } } },
        },
      },
      orderBy,
      ...(search ? {} : { skip, take: limit }),
    });

    if (search) {
      const normalizedSearch = normalizeArabic(search.toLowerCase());
      
      products = products.filter(product => {
        const translation = product.translations[0];
        const name = translation?.name?.toLowerCase() || '';
        const description = translation?.description?.toLowerCase() || '';
        const categoryName = product.category.translations[0]?.name?.toLowerCase() || '';

        const normalizedName = normalizeArabic(name);
        const normalizedDesc = normalizeArabic(description);
        const normalizedCat = normalizeArabic(categoryName);

        return (
          normalizedName.includes(normalizedSearch) ||
          normalizedDesc.includes(normalizedSearch) ||
          normalizedCat.includes(normalizedSearch) ||
          name.includes(search.toLowerCase()) ||
          description.includes(search.toLowerCase())
        );
      });

      products.sort((a, b) => {
        const aName = normalizeArabic(a.translations[0]?.name?.toLowerCase() || '');
        const bName = normalizeArabic(b.translations[0]?.name?.toLowerCase() || '');
        const aExact = aName.startsWith(normalizedSearch);
        const bExact = bName.startsWith(normalizedSearch);
        if (aExact && !bExact) return -1;
        if (!aExact && bExact) return 1;
        return 0;
      });

      const total = products.length;
      products = products.slice(skip, skip + limit);

      const formatted = products.map(p => ({
        id: p.id,
        slug: p.slug,
        name: p.translations[0]?.name || p.slug,
        price: p.price,
        comparePrice: p.comparePrice,
        image: p.images[0]?.url,
        category: p.category.translations[0]?.name || p.category.slug,
      }));

      return NextResponse.json({
        products: formatted,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      });
    }

    const total = await prisma.product.count({ where });

    const formatted = products.map(p => ({
      id: p.id,
      slug: p.slug,
      name: p.translations[0]?.name || p.slug,
      price: p.price,
      comparePrice: p.comparePrice,
      image: p.images[0]?.url,
      category: p.category.translations[0]?.name || p.category.slug,
      images: p.images,
      variants: p.variants,
      translations: p.translations,
    }));

    return NextResponse.json({
      products: formatted,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error('Products API error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch products' },
      { status: 500 }
    );
  }
}
