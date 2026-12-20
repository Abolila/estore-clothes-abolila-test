'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';

interface ProductRow {
  id: string;
  slug: string;
  name: string;
  category: string;
}

function productName(
  product: { slug?: string; translations?: Array<{ locale?: string; name?: string }> },
  locale: string,
) {
  const translations = Array.isArray(product.translations) ? product.translations : [];
  return translations.find((item) => item.locale === locale)?.name
    || translations.find((item) => item.name)?.name
    || product.slug
    || '';
}

function categoryLabel(category: unknown, locale: string) {
  if (!category) return '';
  if (typeof category === 'string') return category;
  if (typeof category !== 'object') return '';
  const row = category as { slug?: string; translations?: Array<{ locale?: string; name?: string }> };
  const translations = Array.isArray(row.translations) ? row.translations : [];
  return translations.find((item) => item.locale === locale)?.name
    || translations.find((item) => item.name)?.name
    || row.slug
    || '';
}

export default function ProductAttributesAdminPage() {
  const { locale } = useParams();
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/products?locale=${locale}&limit=50`);
      const data = await res.json();
      const rows =
        data.products?.map((p: { id: string; slug: string; translations?: Array<{ locale?: string; name?: string }>; category: unknown }) => ({
          id: p.id,
          slug: p.slug,
          name: productName(p, String(locale || 'en')),
          category: categoryLabel(p.category, String(locale || 'en')),
        })) || [];
      setProducts(rows);
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [locale]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="mx-auto w-full max-w-4xl min-w-0">
      <h1 className="font-display text-2xl mb-[8px] sm:text-[34px]">Product Attributes</h1>
      <p className="text-primary-600 mb-[21px]">
        Values follow the template matched to each product&apos;s category.
      </p>

      {loading ? (
        <p>Loading…</p>
      ) : (
        <ul className="divide-y border border-primary-200 rounded-xl bg-white overflow-hidden">
          {products.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-[13px] p-[13px]">
              <div className="min-w-0">
                <p className="font-medium break-words">{p.name}</p>
                <p className="text-sm text-primary-500">{p.category}</p>
              </div>
              <Link
                href={`/${locale}/admin/product-attributes/${p.id}`}
                className="min-h-[44px] inline-flex items-center px-[13px] border border-black rounded-lg hover:bg-black hover:text-white transition-colors"
              >
                Edit
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}