import Link from 'next/link';
import { unstable_setRequestLocale } from 'next-intl/server';
import { prisma } from '@/lib/prisma';
import { homeMetadata } from '@/lib/seo';
import ProductCard from '@/components/product/ProductCard';
import CategoryCard from '@/components/category/CategoryCard';
import HomeRecentlyViewed from './HomeRecentlyViewed';

export const dynamic = 'force-dynamic';

async function getNewArrivals(locale: string) {
  return prisma.product.findMany({
    where: { active: true },
    include: {
      translations: { where: { locale } },
      images: { orderBy: { position: 'asc' }, take: 2 },
      variants: true,
    },
    orderBy: { createdAt: 'desc' },
    take: 8,
  });
}

async function getBestsellers(locale: string) {
  return prisma.product.findMany({
    where: { active: true, featured: true },
    include: {
      translations: { where: { locale } },
      images: { orderBy: { position: 'asc' }, take: 2 },
      variants: true,
    },
    take: 8,
  });
}

async function getCategories(locale: string) {
  return prisma.category.findMany({
    where: { parentId: null },
    include: {
      translations: { where: { locale } },
      _count: { select: { products: true } },
    },
  });
}

interface Props {
  params: { locale: string };
}

export async function generateMetadata({ params: { locale } }: Props) {
  unstable_setRequestLocale(locale);
  return homeMetadata(locale);
}

type HomeMessages = {
  home: Record<string, string>;
  common: { storeName: string };
  nav: { newArrivals: string };
};

export default async function HomePage({ params: { locale } }: Props) {
  unstable_setRequestLocale(locale);
  const messages = (await import(`../../../messages/${locale}.json`)).default as HomeMessages;
  const t = (key: string) => messages.home[key] ?? key;
  const storeName = messages.common.storeName;
  const newArrivalsNav = messages.nav.newArrivals;

  const [newArrivals, bestsellers, categories] = await Promise.all([
    getNewArrivals(locale),
    getBestsellers(locale),
    getCategories(locale),
  ]);

  const displayBestsellers =
    bestsellers.length >= 4
      ? bestsellers
      : await prisma.product.findMany({
          where: { active: true },
          include: {
            translations: { where: { locale } },
            images: { orderBy: { position: 'asc' }, take: 2 },
            variants: true,
          },
          orderBy: { updatedAt: 'desc' },
          take: 8,
        });

  return (
    <div className="animate-fade-in">
      <section className="relative h-[70vh] min-h-[500px] bg-primary-900 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-transparent" />
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1920')",
          }}
        />
        <div className="relative h-full flex items-center">
          <div className="container mx-auto px-4">
            <div className="max-w-2xl text-white">
              <p className="text-sm uppercase tracking-[0.2em] text-primary-300 mb-phi-3 animate-slide-up">
                {t('heroEyebrow')}
              </p>
              <h1 className="font-display text-5xl md:text-7xl mb-phi-3 animate-slide-up [animation-delay:50ms]">
                {storeName}
              </h1>
              <p className="text-lg md:text-xl text-primary-200 mb-phi-4 animate-slide-up [animation-delay:100ms] max-w-lg">
                {t('heroSubtitle')}
              </p>
              <div className="flex flex-wrap gap-phi-3 animate-slide-up [animation-delay:150ms]">
                <Link href={`/${locale}/category/all`} className="btn btn-primary text-lg">
                  {t('shopCollection')}
                </Link>
                <Link
                  href={`/${locale}/category/all?sort=newest`}
                  className="btn btn-secondary border-white text-white hover:bg-white hover:text-black"
                >
                  {newArrivalsNav}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {newArrivals.length > 0 && (
        <section className="py-phi-6 md:py-phi-7">
          <div className="container mx-auto px-4">
            <div className="flex items-end justify-between mb-phi-5 gap-phi-3">
              <div>
                <h2 className="font-display text-3xl md:text-4xl">{t('newArrivals')}</h2>
                <p className="text-primary-500 mt-phi-2 text-sm md:text-base">{t('newArrivalsDesc')}</p>
              </div>
              <Link
                href={`/${locale}/category/all?sort=newest`}
                className="link-underline text-sm uppercase tracking-wider flex-shrink-0"
              >
                {t('viewAll')}
              </Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-phi-3 md:gap-phi-4">
              {newArrivals.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  locale={locale}
                  animationDelay={index * 50}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {categories.length > 0 && (
        <section className="py-phi-6 md:py-phi-7 bg-primary-50">
          <div className="container mx-auto px-4">
            <h2 className="font-display text-3xl md:text-4xl text-center mb-phi-2">{t('categories')}</h2>
            <p className="text-center text-primary-500 mb-phi-5 max-w-md mx-auto">{t('categoriesDesc')}</p>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-phi-3 md:gap-phi-4">
              {categories.map((category, index) => (
                <CategoryCard
                  key={category.id}
                  category={category}
                  locale={locale}
                  animationDelay={index * 50}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {displayBestsellers.length > 0 && (
        <section className="py-phi-6 md:py-phi-7">
          <div className="container mx-auto px-4">
            <div className="flex items-end justify-between mb-phi-5 gap-phi-3">
              <div>
                <h2 className="font-display text-3xl md:text-4xl">{t('bestsellers')}</h2>
                <p className="text-primary-500 mt-phi-2 text-sm md:text-base">{t('bestsellersDesc')}</p>
              </div>
              <Link
                href={`/${locale}/category/all`}
                className="link-underline text-sm uppercase tracking-wider flex-shrink-0"
              >
                {t('viewAll')}
              </Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-phi-3 md:gap-phi-4">
              {displayBestsellers.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  locale={locale}
                  animationDelay={index * 50}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      <HomeRecentlyViewed locale={locale} />

      {newArrivals.length === 0 && categories.length === 0 && (
        <section className="py-phi-7">
          <div className="container mx-auto px-4 text-center">
            <h2 className="font-display text-3xl mb-phi-3">{t('welcome')}</h2>
            <p className="text-primary-500">{t('welcomeDesc')}</p>
          </div>
        </section>
      )}

      <section className="py-phi-6 md:py-phi-7 bg-black text-white">
        <div className="container mx-auto px-4 text-center max-w-xl">
          <h2 className="font-display text-3xl md:text-4xl mb-phi-3">{t('codBannerTitle')}</h2>
          <p className="text-primary-400 mb-phi-4">{t('codBannerText')}</p>
          <Link href={`/${locale}/returns`} className="inline-block link-underline text-sm uppercase tracking-wider">
            {t('returnsLink')}
          </Link>
        </div>
      </section>
    </div>
  );
}