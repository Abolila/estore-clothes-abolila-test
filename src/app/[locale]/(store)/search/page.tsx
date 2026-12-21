import { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { getSeoMessages, storefrontMetadata } from '@/lib/seo';
import ProductCard from '@/components/product/ProductCard';
import FilterSidebar from '@/components/filters/FilterSidebar';
import SearchPageClient from './SearchPageClient';
import VisualSearchPanel from '@/components/search/VisualSearchPanel';
import { loadFilterFacets, searchCatalog } from '@/lib/catalog-search';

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

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { locale } = await params;
  const resolved = await searchParams;
  const query = resolved.q || '';
  const messages = await getSeoMessages(locale);
  const title = query
    ? messages.seo.searchQueryTitle.replace('{query}', query)
    : messages.seo.searchTitle;
  const description = query
    ? messages.seo.searchQueryDescription.replace('{query}', query)
    : messages.seo.searchDescription;

  return storefrontMetadata({
    locale,
    path: '/search',
    title,
    description,
  });
}

export default async function SearchPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const resolvedSearchParams = await searchParams;
  const query = resolvedSearchParams.q || '';
  const tCatalog = await getTranslations('catalog');
  const tFilters = await getTranslations('filters');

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
    searchCatalog({
      q: query,
      locale,
      category: resolvedSearchParams.category,
      minPrice: resolvedSearchParams.minPrice ? Number(resolvedSearchParams.minPrice) : undefined,
      maxPrice: resolvedSearchParams.maxPrice ? Number(resolvedSearchParams.maxPrice) : undefined,
      size: resolvedSearchParams.size,
      color: resolvedSearchParams.color,
      page: Number(resolvedSearchParams.page) || 1,
    }),
    loadFilterFacets(locale),
  ]);

  return (
    <div className="animate-fade-in">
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
            <FilterSidebar config={filterConfig} asDrawer />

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

              {totalPages > 1 && (
                <div className="flex justify-center gap-2 mt-12">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => {
                    const params = new URLSearchParams();
                    for (const [k, v] of Object.entries(resolvedSearchParams)) {
                      if (v) params.set(k, v);
                    }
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
            <div className="flex flex-wrap justify-center gap-3">
              <Link href={`/${locale}/search?q=${encodeURIComponent(query)}`} className="inline-block btn btn-secondary">
                {tFilters('clearFilters')}
              </Link>
              <Link href={`/${locale}/products`} className="inline-block btn btn-primary">
                {tCatalog('viewAll')}
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
