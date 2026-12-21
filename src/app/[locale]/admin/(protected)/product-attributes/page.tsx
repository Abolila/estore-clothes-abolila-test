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

export default function ProductAttributesAdminPage() {
  const { locale } = useParams();
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/products?locale=${locale}&limit=50`);
    const data = await res.json();
    const rows =
      data.products?.map((p: {
        id: string;
        slug: string;
        translations?: { locale?: string; name: string }[];
        category?: { translations?: { locale?: string; name: string }[]; slug?: string } | string | null;
      }) => {
        const name =
          p.translations?.find((t) => t.locale === locale)?.name ||
          p.translations?.[0]?.name ||
          p.slug;
        const category =
          typeof p.category === "string"
            ? p.category
            : p.category?.translations?.find((t) => t.locale === locale)?.name ||
              p.category?.translations?.[0]?.name ||
              p.category?.slug ||
              "—";
        return { id: p.id, slug: p.slug, name, category };
      }) || [];
    setProducts(rows);
    setLoading(false);
  }, [locale]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="container mx-auto px-[21px] py-[34px] max-w-4xl">
      <h1 className="font-display text-[34px] mb-[8px]">Product Attributes</h1>
      <p className="text-primary-600 mb-[21px]">
        Values follow the template matched to each product&apos;s category.
      </p>

      {loading ? (
        <p>Loading…</p>
      ) : (
        <ul className="divide-y border border-primary-200 rounded-xl bg-white overflow-hidden">
          {products.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-[13px] p-[13px]">
              <div>
                <p className="font-medium">{p.name}</p>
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