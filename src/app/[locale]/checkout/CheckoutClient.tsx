'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import {
  getCart,
  cartSubtotal,
  buildAbandonedCartWhatsAppUrl,
  type CartLine,
} from '@/lib/cart';
import { formatPrice } from '@/lib/utils';

export default function CheckoutClient({ locale }: { locale: string }) {
  const t = useTranslations('checkout');
  const tCart = useTranslations('cart');
  const [lines, setLines] = useState<CartLine[]>([]);

  useEffect(() => {
    setLines(getCart());
    const sync = () => setLines(getCart());
    window.addEventListener('abolila-cart-updated', sync);
    return () => window.removeEventListener('abolila-cart-updated', sync);
  }, []);

  if (lines.length === 0) {
    return (
      <p className="text-primary-500">
        {tCart('empty')}{' '}
        <Link href={`/${locale}/category/all`} className="underline">
          {tCart('continueShopping')}
        </Link>
      </p>
    );
  }

  const subtotal = cartSubtotal(lines);
  const whatsappUrl = buildAbandonedCartWhatsAppUrl(lines, locale, t('whatsappOrderIntro'));

  return (
    <div className="space-y-phi-4 p-phi-4 border border-primary-200 rounded-xl bg-primary-50">
      <div className="flex justify-between font-medium">
        <span>{tCart('subtotal')}</span>
        <span>{formatPrice(subtotal)}</span>
      </div>
      <p className="text-sm text-primary-700 leading-relaxed border-t border-primary-200 pt-phi-3">
        {t('confirmCod')}
      </p>
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="block w-full btn btn-primary text-center bg-[#25D366] hover:bg-[#1da851]"
      >
        {t('sendWhatsApp')}
      </a>
      <Link href={`/${locale}/cart`} className="block text-center text-sm underline">
        {t('backToCart')}
      </Link>
    </div>
  );
}