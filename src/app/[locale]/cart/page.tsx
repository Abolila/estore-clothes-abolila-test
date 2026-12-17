import { Metadata } from 'next';
import { unstable_setRequestLocale } from 'next-intl/server';

export const dynamic = 'force-dynamic';
import { getSeoMessages } from '@/lib/seo';
import CartClient from './CartClient';

interface Props {
  params: { locale: string };
}

export async function generateMetadata({ params: { locale } }: Props): Promise<Metadata> {
  unstable_setRequestLocale(locale);
  const m = await getSeoMessages(locale);
  return {
    title: m.seo.cartTitle,
    description: m.seo.cartDescription,
  };
}

export default async function CartPage({ params: { locale } }: Props) {
  unstable_setRequestLocale(locale);
  const messages = (await import(`../../../../messages/${locale}.json`)).default as {
    cart: Record<string, string>;
  };

  return (
    <div className="container mx-auto px-4 py-phi-5 animate-fade-in">
      <h1 className="font-display text-3xl md:text-4xl mb-phi-2">{messages.cart.title}</h1>
      <p className="text-primary-500 mb-phi-5">{messages.cart.subtitle}</p>
      <CartClient locale={locale} />
    </div>
  );
}