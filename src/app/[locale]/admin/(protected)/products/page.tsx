import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { AdminPageGate } from "@/components/admin/AdminPageGate";
import { ProductsTable } from "./ProductsTable";
import { filterFacets } from "@/config/store.config";
import { adminCopy, facetLabel, fillCopy, productStatusLabel } from "@/lib/admin-copy";

interface AdminProductsPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    search?: string;
    status?: string;
    category?: string;
    style?: string;
    material?: string;
    fit?: string;
    season?: string;
    page?: string;
  }>;
}

export default async function AdminProductsPage({
  params,
  searchParams,
}: AdminProductsPageProps) {
  const { locale } = await params;
  const sp = await searchParams;
  const t = await getTranslations("admin");
  const copy = adminCopy(locale);

  const page = Math.max(1, Number(sp.page) || 1);
  const perPage = 24;
  const status = sp.status && sp.status !== "ALL" ? sp.status : undefined;

  const where: Record<string, unknown> = {};
  if (status) where.status = status;
  if (sp.category) where.category = { slug: sp.category };
  if (sp.search?.trim()) {
    const term = sp.search.trim();
    where.OR = [
      { slug: { contains: term, mode: "insensitive" } },
      { translations: { some: { name: { contains: term, mode: "insensitive" } } } },
      { variants: { some: { sku: { contains: term, mode: "insensitive" } } } },
    ];
  }
  const attrFilters = [
    ["style", sp.style],
    ["material", sp.material],
    ["fit", sp.fit],
    ["season", sp.season],
  ].filter(([, v]) => v) as [string, string][];
  if (attrFilters.length) {
    where.AND = attrFilters.map(([fieldKey, value]) => ({
      attributeValues: { some: { fieldKey, value } },
    }));
  }

  const [rows, total, categories] = await Promise.all([
    prisma.product.findMany({
      where,
      include: {
        translations: true,
        images: { orderBy: { position: "asc" }, take: 1 },
        variants: { select: { stock: true, sku: true } },
        category: { include: { translations: true } },
        attributeValues: true,
      },
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    prisma.product.count({ where }),
    prisma.category.findMany({
      include: { translations: true },
      orderBy: { slug: "asc" },
    }),
  ]);

  const products = rows.map((p) => ({
    id: p.id,
    sku: p.variants[0]?.sku ?? p.slug,
    slug: p.slug,
    nameAr: p.translations.find((t) => t.locale === "ar")?.name ?? p.slug,
    nameEn: p.translations.find((t) => t.locale === "en")?.name ?? p.slug,
    nameHe: p.translations.find((t) => t.locale === "he")?.name ?? p.slug,
    price: Number(p.price),
    status: p.status,
    category: p.category
      ? {
          nameEn:
            p.category.translations.find((t) => t.locale === locale)?.name ||
            p.category.translations.find((t) => t.locale === "en")?.name ||
            p.category.slug,
        }
      : null,
    images: p.images.map((i) => ({ url: i.url })),
    variants: p.variants.map((v) => ({ stock: v.stock })),
    style: p.attributeValues.find((a) => a.fieldKey === "style")?.value,
    material: p.attributeValues.find((a) => a.fieldKey === "material")?.value,
    fit: p.attributeValues.find((a) => a.fieldKey === "fit")?.value,
    season: p.attributeValues.find((a) => a.fieldKey === "season")?.value,
  }));

  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    if (v && k !== "page") qs.set(k, v);
  }

  return (
    <AdminPageGate locale={locale} route="products">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold">{t("products")}</h1>
            <p className="text-sm text-muted-foreground">{fillCopy(copy.productsCount, { count: total })}</p>
          </div>
          <Link
            href={`/${locale}/admin/products/new`}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-black px-4 py-2 text-sm font-semibold text-white"
          >
            <Plus className="h-5 w-5" />
            {copy.addProduct}
          </Link>
        </div>

        <form className="flex flex-wrap gap-3 rounded-lg border p-4" method="get">
          <input
            name="search"
            defaultValue={sp.search || ""}
            placeholder={copy.searchNameSku}
            className="min-h-[44px] min-w-[180px] flex-1 rounded-lg border px-3"
          />
          <select
            name="status"
            defaultValue={sp.status || "ALL"}
            className="min-h-[44px] rounded-lg border px-3"
          >
            <option value="ALL">{copy.allStatus}</option>
            <option value="ACTIVE">{productStatusLabel("ACTIVE", locale)}</option>
            <option value="DRAFT">{productStatusLabel("DRAFT", locale)}</option>
            <option value="ARCHIVED">{productStatusLabel("ARCHIVED", locale)}</option>
          </select>
          <select
            name="category"
            defaultValue={sp.category || ""}
            className="min-h-[44px] rounded-lg border px-3"
          >
            <option value="">{copy.allCategories}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.translations.find((tr) => tr.locale === locale)?.name ||
                  c.translations.find((tr) => tr.locale === "en")?.name ||
                  c.slug}
              </option>
            ))}
          </select>
          <select name="style" defaultValue={sp.style || ""} className="min-h-[44px] rounded-lg border px-3">
            <option value="">{copy.style}</option>
            {filterFacets.styles.map((s) => (
              <option key={s} value={s}>{facetLabel(s, locale)}</option>
            ))}
          </select>
          <select name="material" defaultValue={sp.material || ""} className="min-h-[44px] rounded-lg border px-3">
            <option value="">{copy.material}</option>
            {filterFacets.materials.map((s) => (
              <option key={s} value={s}>{facetLabel(s, locale)}</option>
            ))}
          </select>
          <select name="fit" defaultValue={sp.fit || ""} className="min-h-[44px] rounded-lg border px-3">
            <option value="">{copy.fit}</option>
            {filterFacets.fits.map((s) => (
              <option key={s} value={s}>{facetLabel(s, locale)}</option>
            ))}
          </select>
          <select name="season" defaultValue={sp.season || ""} className="min-h-[44px] rounded-lg border px-3">
            <option value="">{copy.season}</option>
            {filterFacets.seasons.map((s) => (
              <option key={s} value={s}>{facetLabel(s, locale)}</option>
            ))}
          </select>
          <button type="submit" className="min-h-[44px] rounded-lg border px-4 font-medium hover:bg-neutral-50">
            {copy.filter}
          </button>
        </form>

        <ProductsTable
          products={products}
          categories={categories.map((c) => ({
            id: c.id,
            nameEn:
              c.translations.find((tr) => tr.locale === locale)?.name ||
              c.translations.find((tr) => tr.locale === "en")?.name ||
              c.slug,
          }))}
          locale={locale}
          currentStatus={sp.status || "ALL"}
          searchQuery={sp.search || ""}
          page={page}
          totalPages={totalPages}
          canDelete
          canDuplicate
        />

        {totalPages > 1 && (
          <div className="flex flex-wrap justify-center gap-2">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => {
              const hrefQs = new URLSearchParams(qs);
              if (p > 1) hrefQs.set("page", String(p));
              return (
                <Link
                  key={p}
                  href={`/${locale}/admin/products?${hrefQs}`}
                  className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border px-3 ${
                    p === page ? "bg-black text-white" : ""
                  }`}
                >
                  {p}
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </AdminPageGate>
  );
}
