import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { brand } from "@/config/store.config";
import { formatPrice } from "@/lib/utils";
import type { HomeCampaign, HomeCoupon, HomeDealProduct, HomeSale } from "@/lib/load-home-promos";
import OfferCountdown from "@/components/home/OfferCountdown";
import { campaignHref, saleHref } from "@/lib/promo-links";
import CouponCopyButton from "@/components/home/CouponCopyButton";

function discountLabel(
  t: Awaited<ReturnType<typeof getTranslations>>,
  discountType: string,
  discountValue: number,
) {
  if (discountType === "PERCENTAGE") return t("home.promoPercentOff", { value: discountValue });
  if (discountType === "FREE_SHIPPING") return t("home.promoFreeShipping");
  return t("home.promoAmountOff", { value: discountValue, symbol: brand.currencySymbol });
}

function campaignHint(
  t: Awaited<ReturnType<typeof getTranslations>>,
  c: HomeCampaign,
) {
  if (c.kind === "BULK_QUANTITY" && c.minItemCount) {
    return t("home.campaignMinItems", { count: c.minItemCount });
  }
  if (c.minOrderAmount) {
    return t("home.campaignMinOrder", {
      amount: `${brand.currencySymbol}${c.minOrderAmount}`,
    });
  }
  return null;
}

export default async function HomePromos({
  locale,
  marquee,
  featuredSale,
  campaigns,
  coupons,
  deals,
  freeShippingThreshold,
}: {
  locale: string;
  marquee: Array<{ label: string; href: string }>;
  featuredSale: HomeSale | null;
  campaigns: HomeCampaign[];
  coupons: HomeCoupon[];
  deals: HomeDealProduct[];
  freeShippingThreshold: number;
}) {
  const t = await getTranslations();
  const isRTL = locale === "ar" || locale === "he";
  const Arrow = isRTL ? ArrowLeft : ArrowRight;
  const hasAny = Boolean(featuredSale || campaigns.length || coupons.length || deals.length);

  if (!hasAny && marquee.length === 0) return null;

  const countdownLabels = {
    days: t("home.countdownDays"),
    hours: t("home.countdownHours"),
    minutes: t("home.countdownMinutes"),
    seconds: t("home.countdownSeconds"),
  };

  return (
    <>
      {/* Offers marquee — immediately after hero */}
      {marquee.length > 0 && (
        <div
          className="overflow-hidden border-b border-neutral-800 bg-neutral-950 py-3 text-sm font-semibold text-white"
          aria-label={t("home.offersMarqueeLabel")}
        >
          <div className="marquee-track">
            {[0, 1].map((copy) => (
              <div key={copy} className="flex gap-[34px]">
                {marquee.map((item, i) => (
                  <span key={`${copy}-${i}`} className="flex items-center gap-[34px]">
                    <Link href={item.href} className="tracking-wide underline-offset-4 hover:underline">
                      {item.label}
                    </Link>
                    <span className="text-neutral-500">·</span>
                  </span>
                ))}
                <span className="flex items-center gap-[34px]">
                  <Link href={`/${locale}/shipping`} className="underline-offset-4 hover:underline">
                    {t("home.freeShipMarquee", {
                      amount: `${brand.currencySymbol}${freeShippingThreshold}`,
                    })}
                  </Link>
                  <span className="text-neutral-500">·</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Featured limited sale — one job */}
      {featuredSale && (
        <section className="relative overflow-hidden bg-black text-white">
          <div
            className="pointer-events-none absolute inset-0 opacity-40"
            aria-hidden="true"
            style={{
              backgroundImage:
                "radial-gradient(ellipse at 20% 0%, rgba(255,255,255,0.18), transparent 55%), linear-gradient(135deg, #111 0%, #1a1a1a 45%, #0a0a0a 100%)",
            }}
          />
          <div className="container-store relative flex flex-col gap-[21px] py-[55px] md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs uppercase tracking-[0.3em] text-white/70">
                {t("home.limitedOffer")}
              </p>
              <h2 className="mt-2 font-display text-[clamp(34px,6vw,72px)] font-bold leading-[1.05] tracking-tight">
                {featuredSale.name}
              </h2>
              <p className="mt-3 max-w-xl text-base leading-relaxed text-white/80 md:text-lg">
                {featuredSale.description || t("home.limitedOfferDesc")}
              </p>
              <p className="mt-4 inline-block border border-white/30 px-[13px] py-[8px] text-sm font-semibold tracking-wide">
                {t("home.salePercent", { value: featuredSale.discountPct })}
              </p>
            </div>
            <div className="flex flex-col items-start gap-[13px] md:items-end">
              {featuredSale.endsAt && (
                <OfferCountdown endsAt={featuredSale.endsAt} labels={countdownLabels} />
              )}
              <Link
                href={saleHref(locale, featuredSale.slug)}
                className="btn-touch inline-flex items-center gap-2 rounded-full bg-white px-8 py-3 font-semibold text-black transition-colors hover:bg-gray-200"
              >
                {t("home.shopSale")}
                <Arrow className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Active campaigns */}
      {campaigns.length > 0 && (
        <section className="container-store py-[55px]">
          <div className="mb-[21px] max-w-2xl">
            <h2 className="text-fib-xl font-bold">{t("home.campaignsTitle")}</h2>
            <p className="mt-2 text-gray-600">{t("home.campaignsDesc")}</p>
          </div>
          <ul className="divide-y divide-neutral-200 border-y border-neutral-200">
            {campaigns.map((c, index) => {
              const hint = campaignHint(t, c);
              return (
                <li key={c.slug}>
                  <Link
                    href={campaignHref(locale, c.slug)}
                    className="group flex flex-col gap-[8px] py-[21px] transition-colors hover:bg-neutral-50 md:flex-row md:items-center md:justify-between md:gap-[21px] md:px-[13px]"
                    style={{ animationDelay: `${index * 40}ms` }}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-[13px] gap-y-1">
                        <h3 className="font-display text-xl font-semibold tracking-tight md:text-2xl">
                          {c.name}
                        </h3>
                        <span className="text-sm font-semibold text-neutral-700">
                          {discountLabel(t, c.discountType, c.discountValue)}
                        </span>
                      </div>
                      {c.blurb ? (
                        <p className="mt-1 max-w-xl text-sm leading-relaxed text-gray-600">{c.blurb}</p>
                      ) : null}
                      {hint ? <p className="mt-1 text-xs text-neutral-500">{hint}</p> : null}
                    </div>
                    <span className="inline-flex items-center gap-2 text-sm font-semibold link-underline">
                      {t("home.shopCampaign")}
                      <Arrow className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Coupon codes */}
      {coupons.length > 0 && (
        <section className="border-y border-neutral-200 bg-neutral-100">
          <div className="container-store py-[55px]">
            <div className="mb-[21px] max-w-2xl">
              <h2 className="text-fib-xl font-bold">{t("home.couponsTitle")}</h2>
              <p className="mt-2 text-gray-600">{t("home.couponsDesc")}</p>
            </div>
            <div className="grid gap-[13px] sm:grid-cols-2 lg:grid-cols-4">
              {coupons.map((c) => (
                <div
                  key={c.code}
                  className="lift flex flex-col justify-between border border-neutral-300 bg-white px-[21px] py-[21px]"
                >
                  <div>
                    <p className="font-mono text-lg font-bold tracking-[0.12em]">{c.code}</p>
                    <p className="mt-2 text-sm leading-relaxed text-gray-600">{c.description}</p>
                  </div>
                  <p className="mt-[13px] text-xs font-semibold uppercase tracking-[0.16em] text-neutral-700">
                    {discountLabel(t, c.discountType, c.discountValue)}
                  </p>
                  <CouponCopyButton code={c.code} />
                </div>
              ))}
            </div>
            <p className="mt-[21px] text-sm text-gray-600">{t("home.couponsCheckoutNote")}</p>
          </div>
        </section>
      )}

      {/* Marked-down deals */}
      {deals.length > 0 && (
        <section className="container-store py-[55px]">
          <div className="mb-[21px] flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-fib-xl font-bold">{t("home.dealsTitle")}</h2>
              <p className="mt-2 text-gray-600">{t("home.dealsDesc")}</p>
            </div>
            <Link href={`/${locale}/products?onSale=true`} className="link-underline text-sm font-semibold">
              {t("home.viewAll")}
            </Link>
          </div>
          <div className="product-grid">
            {deals.map((p) => {
              const pct = Math.round((1 - p.price / p.comparePrice) * 100);
              return (
                <Link
                  key={p.id}
                  href={`/${locale}/products/${p.slug}`}
                  className="lift group block"
                >
                  <div className="relative aspect-[3/4] overflow-hidden bg-neutral-100">
                    {p.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={p.image}
                        alt=""
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        loading="lazy"
                      />
                    ) : null}
                    <span className="absolute start-3 top-3 bg-black px-[10px] py-[5px] text-xs font-semibold text-white">
                      −{pct}%
                    </span>
                  </div>
                  <div className="mt-3 space-y-1">
                    <h3 className="text-sm font-semibold leading-snug">{p.name}</h3>
                    <p className="flex flex-wrap items-baseline gap-2 text-sm">
                      <span className="font-bold">{formatPrice(p.price, locale)}</span>
                      <span className="text-neutral-500 line-through">
                        {formatPrice(p.comparePrice, locale)}
                      </span>
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </>
  );
}
