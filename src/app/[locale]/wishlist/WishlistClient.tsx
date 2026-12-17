'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import ProductCard from '@/components/product/ProductCard';
import { getWishlistIds } from '@/lib/wishlist';

interface WishlistProduct {
  id: string;
  slug: string;
  price: number;
  comparePrice?: number | null;
  translations: { name: string }[];
  images: { url: string; alt?: string | null }[];
  variants: { stock: number; color?: string | null; colorHex?: string | null }[];
}

export default function WishlistClient({ locale }: { locale: string }) {
  const t = useTranslations('wishlist');
  const tCommon = useTranslations('common');
  const [products, setProducts] = useState<WishlistProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const ids = getWishlistIds();
      if (!ids.length) {
        setProducts([]);
        setLoading(false);
        return;
      }
      try {
        const res = await fetch(`/api/products?ids=${ids.join(',')}&locale=${locale}&limit=50`);
        const data = await res.json();
        setProducts(data.products || []);
      } finally {
        setLoading(false);
      }
    };
    load();
    const onUpdate = () => load();
    window.addEventListener('abolila-wishlist-updated', onUpdate);
    return () => window.removeEventListener('abolila-wishlist-updated', onUpdate);
  }, [locale]);

  const hasOutOfStock = products.some((p) =>
    p.variants.every((v) => v.stock === 0)
  );

  if (loading) {
    return <p className="text-primary-500 py-phi-6">{tCommon('loading')}</p>;
  }

  if (products.length === 0) {
    return (
      <div className="text-center py-phi-6 space-y-phi-3">
        <p className="text-lg text-primary-600">{t('empty')}</p>
        <Link href={`/${locale}/category/all`} className="btn btn-primary">
          {t('shopNow')}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-phi-4">
      {hasOutOfStock && (
        <div className="p-phi-3 bg-primary-50 border border-primary-200 rounded-lg text-sm text-primary-700">
          {t('outOfStockNote')}
        </div>
      )}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-phi-3 md:gap-phi-4">
        {products.map((product, index) => {
          const allOut = product.variants.every((v) => v.stock === 0);
          return (
            <div key={product.id} className="relative">
              {allOut && (
                <span className="absolute top-2 left-2 z-10 px-2 py-1 bg-primary-800 text-white text-xs rounded">
                  {tCommon('outOfStock')}
                </span>
              )}
              <ProductCard product={product} locale={locale} animationDelay={index * 40} />
            </div>
          );
        })}
      </div>
    </div>
  );
}