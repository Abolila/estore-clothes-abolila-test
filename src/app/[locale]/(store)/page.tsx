import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { homeMetadata } from "@/lib/seo";
import { loadHomepage } from "@/lib/load-homepage";
import HomeBestsellerCard from "@/components/home/HomeBestsellerCard";
import HomeHeroSlides from "@/components/home/HomeHeroSlides";
import { resolveHomepageSlides } from "@/config/homepage-slides";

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
  const slides = resolveHomepageSlides(campaign.heroImages.find(Boolean));

  return (
    <div className="bg-white text-black">
      {slides.length > 0 ? (
        <HomeHeroSlides
          slides={slides}
          locale={locale}
          title={campaign.title}
          subtitle={campaign.subtitle}
          ctaLabel={campaign.ctaLabel}
          shopHref={shopHref}
        />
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
