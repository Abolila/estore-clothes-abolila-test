import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { getSeoMessages, storefrontMetadata } from '@/lib/seo';
import WishlistClient from './WishlistClient';

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  setRequestLocale(locale);
  const m = await getSeoMessages(locale);
  return storefrontMetadata({
    locale,
    path: '/wishlist',
    title: m.seo.wishlistTitle,
    description: m.seo.wishlistDescription,
    index: false,
  });
}

export default async function WishlistPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const messages = (await import(`../../../../../messages/${locale}.json`)).default as {
    wishlist: Record<string, string>;
  };

  return (
    <div className="container mx-auto px-4 py-phi-5 animate-fade-in">
      <h1 className="font-display text-3xl md:text-4xl mb-phi-2">{messages.wishlist.title}</h1>
      <p className="text-primary-500 mb-phi-5 max-w-xl">{messages.wishlist.subtitle}</p>
      <WishlistClient locale={locale} />
    </div>
  );
}