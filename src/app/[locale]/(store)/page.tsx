import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ArrowRight, ArrowLeft, Truck, Banknote, Shirt } from "lucide-react";
import { hero, homeCategories } from "@/config/store.config";
import { prisma } from "@/lib/prisma";
import { publishedProductWhere } from "@/lib/product-queries";
import ProductCard from "@/components/product/ProductCard";

interface HomePageProps {
  params: Promise<{ locale: string }>;
}

const heroScenes = hero.scenes.map((s) => s.src);
const categories = homeCategories.map((c) => c.key);

async function loadFeatured(locale: string) {
  const rows = await prisma.product.findMany({
    where: { ...publishedProductWhere, featured: true },
    include: {
      translations: { where: { locale } },
      images: { orderBy: { position: "asc" }, take: 2 },
      variants: true,
    },
    orderBy: { createdAt: "desc" },
    take: 8,
  });
  return rows.map((p) => ({
    ...p,
    price: Number(p.price),
    comparePrice: p.comparePrice != null ? Number(p.comparePrice) : null,
  }));
}

export default async function HomePage({ params }: HomePageProps) {
  const { locale } = await params;
  const t = await getTranslations();
  const storeName = t("common.storeName");
  const isRTL = locale === "ar" || locale === "he";
  const Arrow = isRTL ? ArrowLeft : ArrowRight;

  const marqueeItems = [
    t("home.newArrivals"),
    t("categories.men"),
    t("categories.women"),
    t("categories.kids"),
    t("categories.shoes"),
    t("footer.deliveryRegions"),
    t("footer.codOnly"),
  ];

  const why = [
    { icon: Shirt, title: t("home.whyQuality"), desc: t("home.whyQualityDesc") },
    { icon: Truck, title: t("home.whyDelivery"), desc: t("home.whyDeliveryDesc") },
    { icon: Banknote, title: t("home.whyCod"), desc: t("home.whyCodDesc") },
  ];

  // Featured products from the DB; the page still renders if the DB is unreachable.
  let featured: Awaited<ReturnType<typeof loadFeatured>> = [];
  try {
    featured = await loadFeatured(locale);
  } catch {
    featured = [];
  }

  return (
    <div>
      {/* Brand-first, full-bleed hero: one composition, slow crossfading scenes */}
      <section className="relative min-h-[78vh] overflow-hidden bg-neutral-900 text-white">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          {heroScenes.map((src) => (
            <div key={src} className="hero-slide">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" />
            </div>
          ))}
        </div>
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/45 to-black/25"
          aria-hidden="true"
        />
        <div className="container-store relative flex min-h-[78vh] flex-col justify-end gap-5 pb-[55px] pt-[89px]">
          <p className="text-xs uppercase tracking-[0.35em] text-white/80">
            {t("home.heroEyebrow")}
          </p>
          <h1 className="font-display text-[clamp(55px,12vw,144px)] font-bold leading-[1.05] tracking-tight">
            {storeName}
          </h1>
          <p className="max-w-xl text-lg leading-relaxed text-white/90 md:text-xl">
            {t("home.heroSubtitle")}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <Link
              href={`/${locale}/products`}
              className="btn-touch gap-2 rounded-full bg-white px-8 py-3 font-semibold text-black transition-colors hover:bg-gray-200"
            >
              {t("home.shopCollection")}
              <Arrow className="h-5 w-5" aria-hidden="true" />
            </Link>
            <Link
              href={`/${locale}/outfit-builder`}
              className="btn-touch rounded-full border border-white px-8 py-3 font-semibold text-white transition-colors hover:bg-white hover:text-black"
            >
              {t("nav.outfitBuilder")}
            </Link>
          </div>
        </div>
      </section>

      {/* Scrolling strip (decorative) */}
      <div
        className="overflow-hidden border-b border-gray-200 bg-white py-3 text-sm font-semibold"
        aria-hidden="true"
      >
        <div className="marquee-track">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex gap-[34px]">
              {marqueeItems.map((item, i) => (
                <span key={`${copy}-${i}`} className="flex items-center gap-[34px]">
                  <span>{item}</span>
                  <span className="text-gray-600">·</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Categories: golden-ratio tiles */}
      <section className="container-store py-[55px]">
        <div className="mb-[21px] flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-fib-xl font-bold">{t("home.categories")}</h2>
            <p className="text-gray-600">{t("home.categoriesDesc")}</p>
          </div>
          <Link
            href={`/${locale}/products`}
            className="link-underline text-sm font-semibold"
          >
            {t("home.viewAll")}
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-[13px] md:gap-[21px] lg:grid-cols-4">
          {categories.map((key) => (
            <Link
              key={key}
              href={`/${locale}/category/${key}`}
              className="lift group relative block aspect-phi-sm overflow-hidden rounded-phi-lg bg-gray-100"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={homeCategories.find((c) => c.key === key)?.image}
                alt=""
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                loading="lazy"
              />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-[21px] pt-[34px] text-xl font-bold text-white">
                {t(`categories.${key}`)}
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="container-store py-[55px]">
        <div className="mb-[34px] flex items-end justify-between gap-4">
          <h2 className="text-fib-xl font-bold">{t("home.featuredTitle")}</h2>
          <Link href={`/${locale}/products`} className="link-underline text-sm font-semibold">
            {t("home.viewAll")}
          </Link>
        </div>
        {featured.length > 0 ? (
          <div className="product-grid">
            {featured.map((product, index) => (
              <ProductCard key={product.id} product={product} locale={locale} animationDelay={index * 40} />
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-neutral-200 bg-neutral-50 px-6 py-12 text-center">
            <p className="text-lg text-neutral-800">{t("home.welcomeDesc")}</p>
          </div>
        )}
      </section>

      {/* Lookbook teaser */}
      <section className="bg-black text-white">
        <div className="container-store flex flex-col items-start justify-between gap-[21px] py-[55px] md:flex-row md:items-center">
          <div className="max-w-xl">
            <h2 className="text-fib-xl font-bold">{t("home.lookbookTitle")}</h2>
            <p className="mt-2 text-gray-300">{t("home.lookbookDesc")}</p>
          </div>
          <Link
            href={`/${locale}/lookbook`}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white px-[21px] py-[13px] font-semibold text-black transition-colors hover:bg-gray-200"
          >
            {t("home.lookbookCta")}
            <Arrow className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <section className="bg-gray-50 py-[55px]">
        <div className="container-store">
          <h2 className="mb-[34px] text-center text-fib-xl font-bold">
            {t("home.whyTitle")}
          </h2>
          <div className="grid gap-[34px] md:grid-cols-3">
            {why.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex flex-col items-center gap-[13px] text-center">
                <span className="flex h-[55px] w-[55px] items-center justify-center rounded-full bg-black text-white">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <h3 className="text-lg font-semibold">{title}</h3>
                <p className="max-w-sm text-sm leading-relaxed text-gray-600">{desc}</p>
              </div>
            ))}
          </div>
          <p className="mt-[34px] text-center text-sm">
            <Link href={`/${locale}/returns`} className="link-underline font-semibold">
              {t("home.returnsLink")}
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}
