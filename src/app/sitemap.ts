import type { MetadataRoute } from 'next';
import { categories as configCategories } from '@/config/store.config';
import { locales } from '@/lib/i18n';
import { prisma } from '@/lib/prisma';
import { publishedProductWhere } from '@/lib/product-queries';
import { languageAlternates, localeUrl } from '@/lib/seo';

export const dynamic = 'force-dynamic';

const STATIC_PATHS: Array<{
  path: string;
  changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'];
  priority: number;
}> = [
  { path: '', changeFrequency: 'daily', priority: 1 },
  { path: '/products', changeFrequency: 'daily', priority: 0.9 },
  { path: '/lookbook', changeFrequency: 'weekly', priority: 0.6 },
  { path: '/search', changeFrequency: 'weekly', priority: 0.5 },
  { path: '/outfit-builder', changeFrequency: 'weekly', priority: 0.5 },
  { path: '/contact', changeFrequency: 'monthly', priority: 0.4 },
  { path: '/shipping', changeFrequency: 'monthly', priority: 0.4 },
  { path: '/returns', changeFrequency: 'monthly', priority: 0.4 },
  { path: '/privacy', changeFrequency: 'yearly', priority: 0.3 },
  { path: '/terms', changeFrequency: 'yearly', priority: 0.3 },
  { path: '/order-tracking', changeFrequency: 'monthly', priority: 0.3 },
];

function entry(
  locale: string,
  path: string,
  extras: Pick<MetadataRoute.Sitemap[number], 'lastModified' | 'changeFrequency' | 'priority'>,
): MetadataRoute.Sitemap[number] {
  return {
    url: localeUrl(locale, path),
    alternates: { languages: languageAlternates(path) },
    ...extras,
  };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = [];

  for (const locale of locales) {
    for (const page of STATIC_PATHS) {
      pages.push(
        entry(locale, page.path, {
          changeFrequency: page.changeFrequency,
          priority: page.priority,
        }),
      );
    }
  }

  let categorySlugs = configCategories.map((category) => category.slug);
  try {
    const rows = await prisma.category.findMany({
      select: { slug: true },
      orderBy: { slug: 'asc' },
    });
    if (rows.length) categorySlugs = rows.map((row) => row.slug);
  } catch {
    // Keep config categories when the database is unavailable.
  }

  for (const locale of locales) {
    for (const slug of categorySlugs) {
      pages.push(
        entry(locale, `/category/${slug}`, {
          changeFrequency: 'daily',
          priority: 0.8,
        }),
      );
    }
  }

  try {
    const products = await prisma.product.findMany({
      where: publishedProductWhere,
      select: { slug: true, updatedAt: true },
      orderBy: { slug: 'asc' },
    });
    for (const locale of locales) {
      for (const product of products) {
        pages.push(
          entry(locale, `/products/${product.slug}`, {
            lastModified: product.updatedAt,
            changeFrequency: 'daily',
            priority: 0.7,
          }),
        );
      }
    }
  } catch {
    // Product URLs are omitted when the catalog cannot be read.
  }

  return pages;
}
