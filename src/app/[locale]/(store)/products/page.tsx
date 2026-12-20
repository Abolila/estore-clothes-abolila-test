import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getSeoMessages, storefrontMetadata } from "@/lib/seo";
import { prisma } from "@/lib/prisma";
import { filterFacets } from "@/config/store.config";
import {
  buildProductOrderBy,
  buildProductWhere,
  parseProductListSearchParams,
  serializeProduct,
} from "@/lib/product-filters";
import { loadFilterFacets } from "@/lib/catalog-search";
import { campaigns as configCampaigns, saleEvents as configSales } from "@/config/store.config";
import ProductCard from "@/components/product/ProductCard";
import FilterSidebar from "@/components/filters/FilterSidebar";
import SortSelect from "@/components/catalog/SortSelect";
import Link from "next/link";

export const dynamic = "force-dynamic";

interface ProductsPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({ params }: ProductsPageProps): Promise<Metadata> {
  const { locale } = await params;
  const messages = await getSeoMessages(locale);
  return storefrontMetadata({
    locale,
    path: "/products",
    title: messages.seo.catalogTitle,
    description: messages.seo.catalogDescription,
  });
}

async function getFilterConfig(locale: string) {
  const facets = await loadFilterFacets(locale);
  return {
    ...facets,
    styles: [...filterFacets.styles],
    materials: [...filterFacets.materials],
    fits: [...filterFacets.fits],
    seasons: [...filterFacets.seasons],
  };
}

function buildPageHref(
  locale: string,
  searchParams: Record<string, string | string[] | undefined>,
  page: number,
) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(searchParams)) {
    if (k === "page") continue;
    const val = Array.isArray(v) ? v[0] : v;
    if (val) params.set(k, val);
  }
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return `/${locale}/products${qs ? `?${qs}` : ""}`;
}

export default async function ProductsPage({
  params,
  searchParams,
}: ProductsPageProps) {
  const { locale } = await params;
  const raw = await searchParams;
  const t = await getTranslations();
  const tFilters = await getTranslations("filters");
  const tCatalog = await getTranslations("catalog");
  const campaignSlug = typeof raw.campaign === "string" ? raw.campaign : "";
  const saleSlug = typeof raw.sale === "string" ? raw.sale : "";
  const campaign = configCampaigns.find((c) => c.slug === campaignSlug);
  const sale = configSales.find((s) => s.slug === saleSlug);
  const offerName = campaign
    ? campaign.name[locale as "ar" | "en" | "he"] || campaign.name.en
    : sale
      ? sale.name[locale as "ar" | "en" | "he"] || sale.name.en
      : "";

  let filterConfig: Awaited<ReturnType<typeof getFilterConfig>> | null = null;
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
  let dbError = false;

  try {
    const q = parseProductListSearchParams(raw);
    page = q.page;
    const where = buildProductWhere(q);
    const orderBy = buildProductOrderBy(q.sort);
    const skip = (q.page - 1) * q.limit;

    const [rows, count, config] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          translations: { where: { locale } },
          images: { orderBy: { position: "asc" }, take: 2 },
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
    console.error("products page query failed:", err);
    dbError = true;
  }

  return (
    <div className="container-store py-8">
      <div className="mb-8">
        <h1 className="mb-2 text-fib-xl font-bold">{t("nav.products")}</h1>
        <p className="text-primary-500">
          {tFilters("resultsCount", { count: total })}
        </p>
        {offerName ? (
          <p className="mt-3 rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm">
            {t("home.offerContext", { name: offerName })}
          </p>
        ) : null}
      </div>

      {dbError || !filterConfig ? (
        <div className="rounded-lg border border-neutral-200 bg-neutral-50 px-6 py-16 text-center">
          <p className="text-lg font-medium text-neutral-900">
            {tFilters("emptyCatalog")}
          </p>
          <p className="mt-2 text-neutral-600">{tFilters("emptyCatalogHint")}</p>
        </div>
      ) : (
        <div className="flex flex-col gap-8 lg:flex-row">
          <Suspense fallback={null}>
            <FilterSidebar config={filterConfig} asDrawer />
          </Suspense>

          <div className="flex-1">
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-primary-500">
                {total === 0
                  ? tFilters("empty")
                  : tCatalog("showing", { count: products.length, total })}
              </p>
              <SortSelect />
            </div>

            {products.length === 0 ? (
              <div className="rounded-lg border border-dashed border-neutral-300 px-6 py-16 text-center">
                <p className="text-lg text-neutral-700">{tFilters("empty")}</p>
              </div>
            ) : (
              <div className="product-grid">
                {products.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    locale={locale}
                    animationDelay={index * 40}
                  />
                ))}
              </div>
            )}

            {totalPages > 1 && (
              <nav
                className="mt-10 flex flex-wrap items-center justify-center gap-2"
                aria-label="Pagination"
              >
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <Link
                    key={p}
                    href={buildPageHref(locale, raw, p)}
                    className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border px-3 text-sm ${
                      p === page
                        ? "border-black bg-black text-white"
                        : "hover:border-black"
                    }`}
                  >
                    {p}
                  </Link>
                ))}
              </nav>
            )}
          </div>
        </div>
      )}

      <p className="mt-8 text-center text-sm text-gray-500">{t("footer.codOnly")}</p>
    </div>
  );
}
