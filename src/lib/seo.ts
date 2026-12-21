import type { Metadata } from 'next';
import { defaultLocale, locales, type Locale } from '@/lib/i18n';

type SeoMessages = {
  seo: {
    homeTitle: string;
    homeDescription: string;
    catalogTitle: string;
    catalogDescription: string;
    returnsTitle: string;
    returnsDescription: string;
    wishlistTitle: string;
    wishlistDescription: string;
    cartTitle: string;
    cartDescription: string;
    checkoutTitle: string;
    checkoutDescription: string;
    lookbookTitle: string;
    lookbookDescription: string;
    trackingTitle: string;
    trackingDescription: string;
    confirmationTitle: string;
    confirmationDescription: string;
    searchTitle: string;
    searchDescription: string;
    searchQueryTitle: string;
    searchQueryDescription: string;
    categoryTitle: string;
    productTitleSuffix: string;
  };
  common: { storeName: string };
};

const OG_LOCALE: Record<Locale, string> = {
  ar: 'ar_AR',
  en: 'en_US',
  he: 'he_IL',
};

const DEFAULT_OG_IMAGE = '/images/lookbook/real/hero-loop.jpg';

export function getSiteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    process.env.SITE_URL?.trim() ||
    'http://localhost:3000';
  return raw.replace(/\/$/, '');
}

export function absoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const path = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${getSiteUrl()}${path}`;
}

export function localePath(locale: string, path = ''): string {
  const suffix = !path || path === '/' ? '' : path.startsWith('/') ? path : `/${path}`;
  return `/${locale}${suffix}`;
}

export function localeUrl(locale: string, path = ''): string {
  return absoluteUrl(localePath(locale, path));
}

export function languageAlternates(path = ''): Record<string, string> {
  return {
    ar: localeUrl('ar', path),
    en: localeUrl('en', path),
    he: localeUrl('he', path),
    'x-default': localeUrl(defaultLocale, path),
  };
}

export async function getSeoMessages(locale: string): Promise<SeoMessages> {
  const safeLocale = locales.includes(locale as Locale) ? locale : defaultLocale;
  return (await import(`../../messages/${safeLocale}.json`)).default as SeoMessages;
}

function ogLocale(locale: string): string {
  return OG_LOCALE[(locales.includes(locale as Locale) ? locale : defaultLocale) as Locale];
}

export function storefrontMetadata({
  locale,
  path,
  title,
  description,
  image,
  index = true,
}: {
  locale: string;
  path: string;
  title: string;
  description: string;
  image?: string | null;
  index?: boolean;
}): Metadata {
  const url = localeUrl(locale, path);
  const imageUrl = absoluteUrl(image || DEFAULT_OG_IMAGE);
  const alternateLocale = locales
    .filter((item) => item !== locale)
    .map((item) => ogLocale(item));

  return {
    metadataBase: new URL(getSiteUrl()),
    title,
    description,
    alternates: {
      canonical: url,
      languages: languageAlternates(path),
    },
    openGraph: {
      title,
      description,
      url,
      type: 'website',
      locale: ogLocale(locale),
      alternateLocale,
      siteName: locale === 'ar' ? 'أبوليلى' : locale === 'he' ? 'אבוליילי' : 'AboLila',
      images: [{ url: imageUrl }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [imageUrl],
    },
    robots: index ? { index: true, follow: true } : { index: false, follow: false },
  };
}

export async function homeMetadata(locale: string): Promise<Metadata> {
  const m = await getSeoMessages(locale);
  return storefrontMetadata({
    locale,
    path: '',
    title: m.seo.homeTitle,
    description: m.seo.homeDescription,
  });
}

export function categoryMetadata(
  locale: string,
  categoryName: string,
  messages: SeoMessages,
  slug: string,
): Metadata {
  const title = messages.seo.categoryTitle.replace('{name}', categoryName);
  return storefrontMetadata({
    locale,
    path: `/category/${slug}`,
    title,
    description: messages.seo.homeDescription,
  });
}

export function productMetadata({
  locale,
  slug,
  name,
  description,
  messages,
  image,
}: {
  locale: string;
  slug: string;
  name: string;
  description: string;
  messages: SeoMessages;
  image?: string | null;
}): Metadata {
  const title = `${name} | ${messages.common.storeName}`;
  return storefrontMetadata({
    locale,
    path: `/products/${slug}`,
    title,
    description,
    image,
  });
}

export const storeLocales: Locale[] = ['en', 'ar', 'he'];
