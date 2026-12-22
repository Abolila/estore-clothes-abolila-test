import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { homeMetadata } from "@/lib/seo";
import { loadHomepage } from "@/lib/load-homepage";
import HomeBestsellerCard from "@/components/home/HomeBestsellerCard";

export const dynamic = "force-dynamic";

interface HomePageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: HomePageProps): Promise<Metadata> {
  const { locale } = await params;
  return homeMetadata(locale);
}

export default async function HomePage({ params }: HomePageProps) {
  const { locale } = await params;
  const t = await getTranslations();
  const { campaign, shopHref, categories, bestsellers } = await loadHomepage(locale);
  const heroImages = campaign.heroImages.filter(Boolean);

  return (
    <div className="bg-white text-black">
      {heroImages.length > 0 ? (
        <section className="relative isolate min-h-[62vh] overflow-hidden bg-neutral-900 text-white md:min-h-[78vh]">
          <div
            className={`absolute inset-0 grid ${
              heroImages.length === 1
                ? "grid-cols-1"
                : heroImages.length === 2
                  ? "grid-cols-2"
                  : heroImages.length === 3
                    ? "grid-cols-3"
                    : "grid-cols-2 md:grid-cols-4"
            }`}
            aria-hidden="true"
          >
            {heroImages.map((src) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={src}
                src={src}
                alt=""
                className="h-full w-full object-cover object-top"
              />
            ))}
          </div>
          <div
            className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-black/10"
            aria-hidden="true"
          />
          <div className="container-store relative flex min-h-[62vh] items-end pb-10 pt-16 md:min-h-[78vh] md:items-center md:pb-0">
            <div className="max-w-sm rounded-2xl bg-white p-5 text-black shadow-lg md:p-6">
              <h1 className="font-display text-3xl font-bold tracking-tight md:text-4xl">
                {campaign.title}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-neutral-700 md:text-base">
                {campaign.subtitle}
              </p>
              <Link
                href={shopHref}
                className="btn-touch mt-4 inline-flex rounded-md bg-black px-5 py-2.5 text-sm font-semibold uppercase tracking-wide text-white hover:bg-neutral-800"
              >
                {campaign.ctaLabel}
              </Link>
            </div>
          </div>
        </section>
      ) : null}

      {categories.length > 0 ? (
        <section className="container-store py-10 md:py-14">
          <h2 className="mb-6 text-2xl font-bold md:text-3xl">{t("home.shopByCategory")}</h2>
          <div className="grid grid-cols-2 gap-4 md:gap-5 lg:grid-cols-4">
            {categories.map((card) => (
              <Link
                key={card.key}
                href={card.href}
                className="group block"
              >
                <span className="relative block aspect-[3/4] overflow-hidden rounded-2xl bg-neutral-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={card.image}
                    alt=""
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                </span>
                <span className="mt-3 block text-center text-sm font-medium text-black md:text-base">
                  {t(`categories.${card.key}`)}
                </span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {bestsellers.length > 0 ? (
        <section className="container-store pb-14">
          <div className="mb-5">
            <h2 className="text-2xl font-bold md:text-3xl">{t("home.bestsellers")}</h2>
            <p className="mt-1 text-sm text-neutral-600 md:text-base">
              {t("home.bestsellersDesc")}
            </p>
          </div>
          <div className="flex snap-x items-stretch gap-4 overflow-x-auto pb-2 md:grid md:grid-cols-4 md:overflow-visible">
            {bestsellers.map((product) => (
              <HomeBestsellerCard key={product.id} product={product} locale={locale} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
