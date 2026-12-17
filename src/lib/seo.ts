import type { Metadata } from 'next';
import type { Locale } from '@/lib/i18n';

type SeoMessages = {
  seo: {
    homeTitle: string;
    homeDescription: string;
    returnsTitle: string;
    returnsDescription: string;
    wishlistTitle: string;
    wishlistDescription: string;
    cartTitle: string;
    cartDescription: string;
    categoryTitle: string;
    productTitleSuffix: string;
  };
  common: { storeName: string };
};

export async function getSeoMessages(locale: string): Promise<SeoMessages> {
  return (await import(`../../messages/${locale}.json`)).default as SeoMessages;
}

export async function homeMetadata(locale: string): Promise<Metadata> {
  const m = await getSeoMessages(locale);
  return {
    title: m.seo.homeTitle,
    description: m.seo.homeDescription,
    openGraph: {
      title: m.seo.homeTitle,
      description: m.seo.homeDescription,
    },
  };
}

export function categoryMetadata(
  locale: string,
  categoryName: string,
  messages: SeoMessages
): Metadata {
  const title = messages.seo.categoryTitle.replace('{name}', categoryName);
  const description = messages.seo.homeDescription;
  return { title, description };
}

export function productMetadata(
  name: string,
  description: string,
  messages: SeoMessages,
  image?: string
): Metadata {
  const title = `${name} | ${messages.common.storeName}`;
  return {
    title,
    description,
    openGraph: {
      title: name,
      description,
      images: image ? [image] : [],
    },
  };
}

export const storeLocales: Locale[] = ['en', 'ar', 'he'];