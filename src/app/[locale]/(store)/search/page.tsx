import { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { prisma } from '@/lib/prisma';
import { normalizeArabic } from '@/lib/utils';
import ProductCard from '@/components/product/ProductCard';
import FilterSidebar from '@/components/filters/FilterSidebar';
import SearchPageClient from './SearchPageClient';
import VisualSearchPanel from '@/components/search/VisualSearchPanel';

export const dynamic = 'force-dynamic';

type SearchFilters = {
  q?: string;
  category?: string;
  page?: string;
  minPrice?: string;
  maxPrice?: string;
  size?: string;
  color?: string;
  photo?: string;
};

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<SearchFilters>;
}


async function searchProducts(query: string, locale: string, filters: SearchFilters) {
  const page = Number(filters.page) || 1;
  const perPage = 12;
  const skip = (page - 1) * perPage;

  const normalizedQuery = normalizeArabic(query.toLowerCase());

  const products = await prisma.product.findMany({
    where: { status: 'ACTIVE' },
    include: {
      translations: { where: { locale } },
      images: { orderBy: { position: 'asc' }, take: 2 },
      variants: true,
      category: {
        include: { translations: { where: { locale } } },
      },
    },
  });

  const filtered = products.filter(product => {
    const translation = product.translations[0];
    const name = translation?.name?.toLowerCase() || '';
    const description = translation?.description?.toLowerCase() || '';
    const categoryName = product.category?.translations[0]?.name?.toLowerCase() || '';
    
    const normalizedName = normalizeArabic(name);
    const normalizedDesc = normalizeArabic(description);
    const normalizedCat = normalizeArabic(categoryName);

    const matchesQuery = 
      normalizedName.includes(normalizedQuery) ||
      normalizedDesc.includes(normalizedQuery) ||
      normalizedCat.includes(normalizedQuery) ||
      name.includes(query.toLowerCase()) ||
      description.includes(query.toLowerCase());

    if (!matchesQuery) return false;

    if (filters.category && product.category?.slug !== filters.category) {
      return false;
    }

    if (filters.minPrice && Number(product.price) < Number(filters.minPrice)) {
      return false;
    }

    if (filters.maxPrice && Number(product.price) > Number(filters.maxPrice)) {
      return false;
    }

    if (filters.size) {
      const sizes = filters.size.split(',');
      const hasSize = product.variants.some(v => v.size && sizes.includes(v.size));
      if (!hasSize) return false;
    }

    if (filters.color) {
      const colors = filters.color.split(',');
      const hasColor = product.variants.some(v => v.color && colors.includes(v.color));
      if (!hasColor) return false;
    }

    return true;
  });

  filtered.sort((a, b) => {
    const aName = normalizeArabic(a.translations[0]?.name?.toLowerCase() || '');
    const bName = normalizeArabic(b.translations[0]?.name?.toLowerCase() || '');
    
    const aExact = aName.includes(normalizedQuery);
    const bExact = bName.includes(normalizedQuery);
    
    if (aExact && !bExact) return -1;
    if (!aExact && bExact) return 1;
    return 0;
  });

  const total = filtered.length;
  const paginatedProducts = filtered.slice(skip, skip + perPage);

  // Prisma Decimal cannot cross the server→client boundary: send plain numbers.
  const plain = paginatedProducts.map((p) => ({
    ...p,
    price: Number(p.price),
    comparePrice: p.comparePrice != null ? Number(p.comparePrice) : null,
  }));

  return {
    products: plain,
    total,
    page,
    perPage,
    totalPages: Math.ceil(total / perPage),
  };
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
      where: { status: 'ACTIVE' },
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
  const prices = products.map(p => Number(p.price));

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

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const resolved = await searchParams;
  const query = resolved.q || '';
  
  return {
    title: query ? `Search: ${query} | AboLila` : 'Search | AboLila',
    description: query ? `Search results for "${query}"` : 'Search products at AboLila',
  };
}

export default async function SearchPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const resolvedSearchParams = await searchParams;
  const query = resolvedSearchParams.q || '';
  const tCatalog = await getTranslations('catalog');

  const photoFocus = resolvedSearchParams.photo === '1';

  if (!query) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-3xl mb-4">{tCatalog('searchTitle')}</h1>
        <p className="text-primary-500 mb-8">{tCatalog('searchHint')}</p>
        <SearchPageClient locale={locale} />
        <div className="text-start">
          <VisualSearchPanel locale={locale} autoFocus={photoFocus} />
        </div>
      </div>
    );
  }

  const [{ products, total, page, totalPages }, filterConfig] = await Promise.all([
    searchProducts(query, locale, resolvedSearchParams),
    getFilterConfig(locale),
  ]);

  return (
    <div className="animate-fade-in">
      {/* Search Header */}
      <section className="bg-primary-50 py-8 md:py-12">
        <div className="container mx-auto px-4">
          <SearchPageClient locale={locale} initialQuery={query} />
          <VisualSearchPanel locale={locale} autoFocus={photoFocus} />
          <p className="text-primary-500 mt-4">
            {total > 0
              ? tCatalog('found', { total, query })
              : tCatalog('noneFor', { query })}
          </p>
        </div>
      </section>

      <div className="container mx-auto px-4 py-8">
        {/* Breadcrumb */}
        <nav className="mb-6 text-sm">
          <ol className="flex items-center gap-2 text-primary-500">
            <li>
              <Link href={`/${locale}`} className="hover:text-black">
                {tCatalog('home')}
              </Link>
            </li>
            <li>/</li>
            <li className="text-black">{tCatalog('searchTitle')}: {query}</li>
          </ol>
        </nav>

        {products.length > 0 ? (
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Filters */}
            <FilterSidebar config={filterConfig} asDrawer />

            {/* Products Grid */}
            <div className="flex-1">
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
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => {
                    const params = new URLSearchParams(resolvedSearchParams as Record<string, string>);
                    params.set('page', String(pageNum));
                    return (
                      <Link
                        key={pageNum}
                        href={`/${locale}/search?${params.toString()}`}
                        className={`w-10 h-10 flex items-center justify-center rounded-lg transition-colors ${
                          pageNum === page
                            ? 'bg-black text-white'
                            : 'border border-primary-200 hover:border-black'
                        }`}
                      >
                        {pageNum}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="text-center py-16">
            <p className="text-primary-500 text-lg mb-4">
              {tCatalog('noneFor', { query })}
            </p>
            <Link
              href={`/${locale}/category/all`}
              className="inline-block btn btn-primary"
            >
              {tCatalog('viewAll')}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
