import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import ProductCard from '@/components/product/ProductCard';
import FilterSidebar from '@/components/filters/FilterSidebar';
import CategoryHeader from './CategoryHeader';

export const dynamic = 'force-dynamic';

interface Props {
  params: { locale: string; slug: string };
  searchParams: { 
    page?: string;
    minPrice?: string;
    maxPrice?: string;
    size?: string;
    color?: string;
    inStock?: string;
    sort?: string;
  };
}

async function getCategory(slug: string, locale: string) {
  if (slug === 'all') {
    return {
      id: 'all',
      slug: 'all',
      translations: [{ name: 'All Products', description: 'Browse our complete collection' }],
      children: [],
    };
  }

  return prisma.category.findUnique({
    where: { slug },
    include: {
      translations: { where: { locale } },
      children: {
        include: {
          translations: { where: { locale } },
          _count: { select: { products: true } },
        },
      },
    },
  });
}

async function getProducts(
  categorySlug: string, 
  locale: string, 
  filters: Props['searchParams']
) {
  const page = Number(filters.page) || 1;
  const perPage = 12;
  const skip = (page - 1) * perPage;

  const where: any = { active: true };
  
  if (categorySlug !== 'all') {
    const category = await prisma.category.findUnique({ where: { slug: categorySlug } });
    if (category) {
      where.categoryId = category.id;
    }
  }

  if (filters.minPrice || filters.maxPrice) {
    where.price = {};
    if (filters.minPrice) where.price.gte = Number(filters.minPrice);
    if (filters.maxPrice) where.price.lte = Number(filters.maxPrice);
  }

  if (filters.size) {
    where.variants = {
      some: {
        size: { in: filters.size.split(',') },
        ...(filters.inStock === 'true' ? { stock: { gt: 0 } } : {}),
      },
    };
  }

  if (filters.color) {
    where.variants = {
      ...where.variants,
      some: {
        ...where.variants?.some,
        color: { in: filters.color.split(',') },
      },
    };
  }

  if (filters.inStock === 'true' && !filters.size) {
    where.variants = { some: { stock: { gt: 0 } } };
  }

  let orderBy: any = { createdAt: 'desc' };
  switch (filters.sort) {
    case 'price-asc':
      orderBy = { price: 'asc' };
      break;
    case 'price-desc':
      orderBy = { price: 'desc' };
      break;
    case 'newest':
      orderBy = { createdAt: 'desc' };
      break;
  }

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: {
        translations: { where: { locale } },
        images: { orderBy: { position: 'asc' }, take: 2 },
        variants: true,
      },
      orderBy,
      skip,
      take: perPage,
    }),
    prisma.product.count({ where }),
  ]);

  return { products, total, page, perPage, totalPages: Math.ceil(total / perPage) };
}

async function getFilterConfig(locale: string) {
  const [categories, products] = await Promise.all([
    prisma.category.findMany({
      where: { parentId: null },
      include: {
        translations: { where: { locale } },
        _count: { select: { products: true } },
      },
    }),
    prisma.product.findMany({
      where: { active: true },
      select: {
        price: true,
        variants: { select: { size: true, color: true, colorHex: true } },
      },
    }),
  ]);

  const sizes = Array.from(new Set(products.flatMap(p => p.variants.map(v => v.size).filter(Boolean))));
  const colorMap = new Map<string, string>();
  products.forEach(p => {
    p.variants.forEach(v => {
      if (v.color && v.colorHex) colorMap.set(v.color, v.colorHex);
    });
  });
  const colors = Array.from(colorMap.entries()).map(([name, hex]) => ({ name, hex }));
  const prices = products.map(p => p.price);

  return {
    categories: categories.map(c => ({
      slug: c.slug,
      name: c.translations[0]?.name || c.slug,
      count: c._count.products,
    })),
    sizes: sizes as string[],
    colors,
    priceRange: {
      min: Math.min(...prices, 0),
      max: Math.max(...prices, 1000),
    },
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const category = await getCategory(params.slug, params.locale);
  
  if (!category) {
    return { title: 'Category Not Found' };
  }

  const translation = category.translations[0];
  const name = translation?.name || category.slug;

  return {
    title: `${name} | ABOLILA`,
    description: translation?.description || `Shop ${name} at ABOLILA`,
  };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { locale, slug } = params;
  
  const category = await getCategory(slug, locale);

  if (!category) {
    notFound();
  }

  const [{ products, total, page, totalPages }, filterConfig] = await Promise.all([
    getProducts(slug, locale, searchParams),
    getFilterConfig(locale),
  ]);

  const translation = category.translations[0];

  return (
    <div className="animate-fade-in">
      {/* Category Header */}
      <CategoryHeader
        name={translation?.name || category.slug}
        description={translation?.description}
        productCount={total}
        subcategories={category.children?.map(c => ({
          slug: c.slug,
          name: c.translations[0]?.name || c.slug,
          count: c._count?.products || 0,
        }))}
        locale={locale}
      />

      <div className="container mx-auto px-4 py-8">
        {/* Breadcrumb */}
        <nav className="mb-6 text-sm">
          <ol className="flex items-center gap-2 text-primary-500">
            <li>
              <Link href={`/${locale}`} className="hover:text-black">
                Home
              </Link>
            </li>
            <li>/</li>
            <li className="text-black">{translation?.name || category.slug}</li>
          </ol>
        </nav>

        <div className="flex flex-col lg:flex-row gap-8">
          {/* Filters */}
          <FilterSidebar config={filterConfig} asDrawer />

          {/* Products Grid */}
          <div className="flex-1">
            {/* Sort & Results Count */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <p className="text-primary-500">
                Showing {products.length} of {total} products
              </p>
              <select
                defaultValue={searchParams.sort || 'newest'}
                onChange={(e) => {
                  const params = new URLSearchParams(window.location.search);
                  params.set('sort', e.target.value);
                  window.location.search = params.toString();
                }}
                className="px-4 py-2 border border-primary-200 rounded-lg focus:outline-none focus:border-black"
              >
                <option value="newest">Newest</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>

            {products.length > 0 ? (
              <>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
                  {products.map((product, index) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      locale={locale}
                      animationDelay={index * 30}
                    />
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex justify-center gap-2 mt-12">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                      <Link
                        key={pageNum}
                        href={`/${locale}/category/${slug}?page=${pageNum}${
                          searchParams.sort ? `&sort=${searchParams.sort}` : ''
                        }`}
                        className={`w-10 h-10 flex items-center justify-center rounded-lg transition-colors ${
                          pageNum === page
                            ? 'bg-black text-white'
                            : 'border border-primary-200 hover:border-black'
                        }`}
                      >
                        {pageNum}
                      </Link>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-16">
                <p className="text-primary-500 text-lg mb-4">No products found</p>
                <Link
                  href={`/${locale}/category/all`}
                  className="inline-block btn btn-secondary"
                >
                  View All Products
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
