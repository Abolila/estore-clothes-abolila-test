'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { addToCart } from '@/lib/cart';
import { formatPrice } from '@/lib/utils';
import type { CompleteLookItem } from '@/lib/complete-look';

export default function CompleteTheLook({
  items,
  locale,
}: {
  items: CompleteLookItem[];
  locale: string;
}) {
  const t = useTranslations('product');
  const tOutfit = useTranslations('outfit');
  const [addedId, setAddedId] = useState<string | null>(null);

  if (items.length === 0) return null;

  function addItem(item: CompleteLookItem) {
    addToCart({
      variantId: item.variant.id,
      productId: item.id,
      productSlug: item.slug,
      name: item.name,
      price: item.price,
      image: item.image,
      size: item.variant.size ?? undefined,
      color: item.variant.color ?? undefined,
      colorHex: item.variant.colorHex ?? undefined,
      maxStock: item.variant.stock,
    });
    setAddedId(item.id);
    setTimeout(() => setAddedId(null), 2000);
  }

  return (
    <section className="mt-16 border-t border-primary-100 pt-8">
      <h2 className="font-display mb-2 text-2xl">{t('completeTheLook')}</h2>
      <p className="mb-8 text-sm text-primary-600">{t('completeTheLookHint')}</p>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6">
        {items.map((item) => (
          <article key={item.id} className="space-y-3">
            <Link href={`/${locale}/products/${item.slug}`} className="block">
              <div className="relative mb-3 aspect-[3/4] overflow-hidden rounded-lg bg-primary-100">
                {item.image && (
                  <Image
                    src={item.image}
                    alt={item.name}
                    fill
                    sizes="(max-width: 768px) 50vw, 33vw"
                    className="object-cover"
                  />
                )}
              </div>
              <p className="text-xs uppercase tracking-wide text-primary-500">
                {tOutfit(`slots.${item.outfitSlot}`)}
              </p>
              <h3 className="font-medium">{item.name}</h3>
              <p className="text-sm">{formatPrice(item.price, locale)}</p>
            </Link>
            <button
              type="button"
              onClick={() => addItem(item)}
              className="w-full rounded-lg border border-black py-2 text-sm font-medium hover:bg-black hover:text-white"
            >
              {addedId === item.id ? t('addedToCart') : t('addToCart')}
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
