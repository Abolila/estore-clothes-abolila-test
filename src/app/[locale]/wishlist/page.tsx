import { Metadata } from 'next';
import { unstable_setRequestLocale } from 'next-intl/server';

export const dynamic = 'force-dynamic';
import { getSeoMessages } from '@/lib/seo';
import WishlistClient from './WishlistClient';

interface Props {
  params: { locale: string };
}

export async function generateMetadata({ params: { locale } }: Props): Promise<Metadata> {
  unstable_setRequestLocale(locale);
  const m = await getSeoMessages(locale);
  return {
    title: m.seo.wishlistTitle,
    description: m.seo.wishlistDescription,
  };
}

export default async function WishlistPage({ params: { locale } }: Props) {
  unstable_setRequestLocale(locale);
  const messages = (await import(`../../../../messages/${locale}.json`)).default as {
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