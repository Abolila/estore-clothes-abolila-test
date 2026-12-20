import { Suspense } from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { prisma } from '@/lib/prisma';
import ProductCard from '@/components/product/ProductCard';
import FilterSidebar from '@/components/filters/FilterSidebar';
import CategoryHeader from './CategoryHeader';
import SortSelect from '@/components/catalog/SortSelect';
import { getSeoMessages, categoryMetadata } from '@/lib/seo';
import { categories as configCategories, filterFacets } from '@/config/store.config';
import {
  buildProductOrderBy,
  buildProductWhere,
  parseProductListSearchParams,
  serializeProduct,
} from '@/lib/product-filters';

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

type CategoryView = {
  id: string;
  slug: string;
  translations: { name: string; description?: string }[];
  children?: {
    slug: string;
    translations: { name: string }[];
    _count?: { products: number };
  }[];
};

async function getCategory(slug: string, locale: string): Promise<CategoryView | null> {
  if (slug === 'all') {
    return {
      id: 'all',
      slug: 'all',
      translations: [{ name: 'All Products', description: 'Browse our complete collection' }],
      children: [],
    };
  }

  try {
    const row = await prisma.category.findUnique({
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
    if (row) return row;
  } catch (err) {
    console.error('category lookup failed:', err);
  }

  // Known store categories must never 404 when the DB is empty / unreachable.
  const fromConfig = configCategories.find((c) => c.slug === slug);
  if (!fromConfig) return null;
  const name =
    (fromConfig.name as Record<string, string>)[locale] || fromConfig.name.en;
  return {
    id: `config-${slug}`,
    slug,
    translations: [{ name }],
    children: [],
  };
}

async function getFilterConfig(locale: string) {
  try {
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

    const sizes = Array.from(
      new Set(products.flatMap((p) => p.variants.map((v) => v.size).filter(Boolean) as string[])),
    );
    const colorMap = new Map<string, string>();
    products.forEach((p) => {
      p.variants.forEach((v) => {
        if (v.color && v.colorHex) colorMap.set(v.color, v.colorHex);
      });
    });
    const prices = products.map((p) => Number(p.price));

    return {
      categories: (categories.length
        ? categories.map((c) => ({
            slug: c.slug,
            name: c.translations[0]?.name || c.slug,
            count: c._count.products,
          }))
        : configCategories.map((c) => ({
            slug: c.slug,
            name: (c.name as Record<string, string>)[locale] || c.name.en,
            count: 0,
          }))),
      sizes,
      colors: Array.from(colorMap.entries()).map(([name, hex]) => ({ name, hex })),
      priceRange: {
        min: prices.length ? Math.min(...prices) : 0,
        max: prices.length ? Math.max(...prices) : 1000,
      },
      styles: [...filterFacets.styles],
      materials: [...filterFacets.materials],
      fits: [...filterFacets.fits],
      seasons: [...filterFacets.seasons],
    };
  } catch {
    return {
      categories: configCategories.map((c) => ({
        slug: c.slug,
        name: (c.name as Record<string, string>)[locale] || c.name.en,
        count: 0,
      })),
      sizes: [] as string[],
      colors: [] as { name: string; hex: string }[],
      priceRange: { min: 0, max: 1000 },
      styles: [...filterFacets.styles],
      materials: [...filterFacets.materials],
      fits: [...filterFacets.fits],
      seasons: [...filterFacets.seasons],
    };
  }
}

function buildPageHref(
  locale: string,
  slug: string,
  searchParams: Record<string, string | string[] | undefined>,
  page: number,
) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(searchParams)) {
    if (k === 'page') continue;
    const val = Array.isArray(v) ? v[0] : v;
    if (val) params.set(k, val);
  }
  if (page > 1) params.set('page', String(page));
  const qs = params.toString();
  return `/${locale}/category/${slug}${qs ? `?${qs}` : ''}`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  try {
    const category = await getCategory(slug, locale);
    if (!category) return { title: 'Category Not Found' };
    const translation = category.translations[0];
    const name = translation?.name || category.slug;
    const messages = await getSeoMessages(locale);
    return categoryMetadata(locale, name, messages, slug);
  } catch {
    return { title: 'Category' };
  }
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { locale, slug } = await params;
  const resolvedSearchParams = await searchParams;
  const tCatalog = await getTranslations('catalog');
  const tFilters = await getTranslations('filters');

  let category: Awaited<ReturnType<typeof getCategory>> = null;
  let products: Array<{
    id: string;
    slug: string;
    price: number;
    comparePrice: number | null;
    translations: { name: string; description?: string | null }[];
    images: { url: string; alt?: string | null }[];
    variants: { id: string; size: string | null; color: string | null; stock: number }[];
  }> = [];
  let total = 0;
  let page = 1;
  let totalPages = 0;
  let filterConfig: Awaited<ReturnType<typeof getFilterConfig>> | null = null;
  let dbError = false;

  try {
    category = await getCategory(slug, locale);
    if (!category) notFound();

    const q = parseProductListSearchParams(resolvedSearchParams);
    page = q.page;
    const where = buildProductWhere(q, { categorySlug: slug });
    const orderBy = buildProductOrderBy(q.sort);
    const skip = (q.page - 1) * q.limit;

    const [rows, count, config] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          translations: { where: { locale } },
          images: { orderBy: { position: 'asc' }, take: 2 },
          variants: true,
        },
        orderBy,
        skip,
        take: q.limit,
      }),
      prisma.product.count({ where }),
      getFilterConfig(locale),
    ]);
    products = rows.map((row) => serializeProduct(row)) as typeof products;
    total = count;
    totalPages = Math.max(1, Math.ceil(total / q.limit));
    filterConfig = config;
  } catch (err) {
    console.error('category page query failed:', err);
    dbError = true;
    if (!category && slug !== 'all') {
      // If category lookup itself failed, show empty state rather than 500
      category = {
        id: slug,
        slug,
        translations: [{ name: slug, description: '' }],
        children: [],
      };
    }
  }

  if (!category) notFound();

  const translation = category.translations[0];

  return (
    <div className="animate-fade-in">
      <CategoryHeader
        name={translation?.name || category.slug}
        description={(translation as { description?: string } | undefined)?.description}
        productCount={total}
        subcategories={category.children?.map((c) => ({
          slug: c.slug,
          name: c.translations[0]?.name || c.slug,
          count: c._count?.products || 0,
        }))}
        locale={locale}
      />

      <div className="container mx-auto px-4 py-8">
        <nav className="mb-6 text-sm">
          <ol className="flex items-center gap-2 text-primary-500">
            <li>
              <Link href={`/${locale}`} className="hover:text-black">
                {tCatalog('home')}
              </Link>
            </li>
            <li>/</li>
            <li className="text-black">{translation?.name || category.slug}</li>
          </ol>
        </nav>

        {dbError || !filterConfig ? (
          <div className="rounded-lg border border-neutral-200 bg-neutral-50 px-6 py-16 text-center">
            <p className="text-lg font-medium text-neutral-900">{tFilters('emptyCatalog')}</p>
            <p className="mt-2 text-neutral-600">{tFilters('emptyCatalogHint')}</p>
          </div>
        ) : (
          <div className="flex flex-col gap-8 lg:flex-row">
            <Suspense fallback={null}>
              <FilterSidebar config={filterConfig} asDrawer hideCategory />
            </Suspense>

            <div className="flex-1">
              <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <p className="text-primary-500">
                  {tCatalog('showing', { count: products.length, total })}
                </p>
                <Suspense fallback={null}>
                  <SortSelect
                    defaultValue={
                      (Array.isArray(resolvedSearchParams.sort)
                        ? resolvedSearchParams.sort[0]
                        : resolvedSearchParams.sort) || 'newest'
                    }
                  />
                </Suspense>
              </div>

              {products.length > 0 ? (
                <>
                  <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6">
                    {products.map((product, index) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        locale={locale}
                        animationDelay={index * 30}
                      />
                    ))}
                  </div>

                  {totalPages > 1 && (
                    <div className="mt-12 flex flex-wrap justify-center gap-2">
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                        <Link
                          key={pageNum}
                          href={buildPageHref(locale, slug, resolvedSearchParams, pageNum)}
                          className={`flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg transition-colors ${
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
                <div className="py-16 text-center">
                  <p className="mb-4 text-lg text-primary-500">{tFilters('empty')}</p>
                  <Link href={`/${locale}/products`} className="btn btn-secondary inline-block">
                    {tCatalog('viewAll')}
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
