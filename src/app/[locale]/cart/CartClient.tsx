'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import {
  getCart,
  updateCartLine,
  removeCartLine,
  cartSubtotal,
  buildAbandonedCartWhatsAppUrl,
  type CartLine,
} from '@/lib/cart';
import { formatPrice } from '@/lib/utils';

export default function CartClient({ locale }: { locale: string }) {
  const t = useTranslations('cart');
  const tCommon = useTranslations('common');
  const tProduct = useTranslations('product');
  const [lines, setLines] = useState<CartLine[]>([]);

  useEffect(() => {
    const sync = () => setLines(getCart());
    sync();
    window.addEventListener('abolila-cart-updated', sync);
    return () => window.removeEventListener('abolila-cart-updated', sync);
  }, []);

  const subtotal = cartSubtotal(lines);
  const whatsappUrl =
    lines.length > 0
      ? buildAbandonedCartWhatsAppUrl(lines, locale, t('whatsappIntro'))
      : '';

  if (lines.length === 0) {
    return (
      <div className="text-center py-phi-6 space-y-phi-3">
        <p className="text-lg text-primary-600">{t('empty')}</p>
        <Link href={`/${locale}/category/all`} className="btn btn-primary">
          {t('continueShopping')}
        </Link>
      </div>
    );
  }

  return (
    <div className="grid lg:grid-cols-3 gap-phi-5">
      <div className="lg:col-span-2 space-y-phi-3">
        {lines.map((line, index) => (
          <div
            key={`${line.productId}-${line.size}-${line.color}-${index}`}
            className="flex gap-phi-3 p-phi-3 border border-primary-200 rounded-lg"
          >
            <div className="relative w-24 h-32 bg-primary-100 rounded overflow-hidden flex-shrink-0">
              {line.image && (
                <Image src={line.image} alt={line.name} fill className="object-cover" sizes="96px" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <Link
                href={`/${locale}/products/${line.slug}`}
                className="font-medium hover:underline line-clamp-2"
              >
                {line.name}
              </Link>
              {(line.size || line.color) && (
                <p className="text-sm text-primary-500 mt-1">
                  {[line.size, line.color].filter(Boolean).join(' · ')}
                </p>
              )}
              <p className="font-semibold mt-2">{formatPrice(line.price)}</p>
              <div className="flex items-center gap-phi-2 mt-phi-2">
                <label className="text-sm text-primary-500">{tProduct('quantity')}</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={line.quantity}
                  onChange={(e) => updateCartLine(index, { quantity: Number(e.target.value) })}
                  className="w-16 px-2 py-1 border rounded"
                />
                <button
                  type="button"
                  onClick={() => removeCartLine(index)}
                  className="text-sm text-primary-500 hover:text-black underline"
                >
                  {t('remove')}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="lg:sticky lg:top-24 h-fit p-phi-4 bg-primary-50 rounded-xl space-y-phi-3">
        <h2 className="font-semibold text-lg">{t('summary')}</h2>
        <div className="flex justify-between text-sm">
          <span className="text-primary-600">{t('subtotal')}</span>
          <span className="font-medium">{formatPrice(subtotal)}</span>
        </div>
        <p className="text-xs text-primary-500 border-t border-primary-200 pt-phi-3">
          {t('codNote')}
        </p>
        <Link
          href={`/${locale}/checkout`}
          className="block w-full btn btn-primary text-center"
        >
          {t('checkout')}
        </Link>
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 w-full btn btn-secondary bg-[#25D366] border-[#25D366] text-white hover:bg-[#1da851] hover:border-[#1da851]"
        >
          {t('whatsappRecover')}
        </a>
        <p className="text-xs text-primary-500 text-center">{t('whatsappHint')}</p>
      </div>
    </div>
  );
}