import { prisma } from "@/lib/prisma";
import { brand, campaigns as configCampaigns, coupons as configCoupons, saleEvents as configSales } from "@/config/store.config";
import { publishedProductWhere } from "@/lib/product-queries";
import {
  freeShippingCouponDescription,
  getFreeShippingThreshold,
} from "@/lib/free-shipping";

export type HomeSale = {
  slug: string;
  name: string;
  description: string;
  discountPct: number;
  endsAt: string | null;
};

export type HomeCampaign = {
  slug: string;
  name: string;
  blurb: string;
  kind: string;
  discountType: string;
  discountValue: number;
  minItemCount: number | null;
  minOrderAmount: number | null;
  endsAt: string | null;
};

export type HomeCoupon = {
  code: string;
  description: string;
  discountType: string;
  discountValue: number;
  minOrderAmount: number | null;
};

export type HomeDealProduct = {
  id: string;
  slug: string;
  name: string;
  price: number;
  comparePrice: number;
  image: string | null;
};

function pickL3(
  locale: string,
  ar: string | null | undefined,
  en: string | null | undefined,
  he: string | null | undefined,
  fallback = "",
) {
  if (locale === "ar") return ar || en || he || fallback;
  if (locale === "he") return he || en || ar || fallback;
  return en || ar || he || fallback;
}

function isLive(startsAt: Date | null | undefined, endsAt: Date | null | undefined, now: Date) {
  if (startsAt && startsAt.getTime() > now.getTime()) return false;
  if (endsAt && endsAt.getTime() < now.getTime()) return false;
  return true;
}

function configFallback(locale: string, freeShippingThreshold: number) {
  const now = new Date();
  const sales: HomeSale[] = configSales.map((s) => ({
    slug: s.slug,
    name: pickL3(locale, s.name.ar, s.name.en, s.name.he),
    description: pickL3(locale, s.desc.ar, s.desc.en, s.desc.he),
    discountPct: s.discountPct,
    endsAt: new Date(now.getTime() + s.days * 24 * 60 * 60 * 1000).toISOString(),
  }));
  const campaigns: HomeCampaign[] = configCampaigns.map((c) => ({
    slug: c.slug,
    name: pickL3(locale, c.name.ar, c.name.en, c.name.he),
    blurb: pickL3(locale, c.blurb.ar, c.blurb.en, c.blurb.he),
    kind: c.kind,
    discountType: c.discountType,
    discountValue: c.discountValue,
    minItemCount: "minItemCount" in c ? (c.minItemCount ?? null) : null,
    minOrderAmount: "minOrderAmount" in c ? (c.minOrderAmount ?? null) : null,
    endsAt: new Date(now.getTime() + 45 * 24 * 60 * 60 * 1000).toISOString(),
  }));
  const coupons: HomeCoupon[] = configCoupons.map((c) => ({
    code: c.code,
    description:
      c.discountType === "FREE_SHIPPING"
        ? freeShippingCouponDescription(locale, freeShippingThreshold)
        : pickL3(locale, c.descriptionL3.ar, c.descriptionL3.en, c.descriptionL3.he, c.description),
    discountType: c.discountType,
    discountValue: c.discountValue,
    minOrderAmount:
      c.discountType === "FREE_SHIPPING" ? freeShippingThreshold : (c.minOrderAmount ?? null),
  }));
  return { sales, campaigns, coupons };
}

export type HomePromosPayload = {
  sales: HomeSale[];
  featuredSale: HomeSale | null;
  campaigns: HomeCampaign[];
  coupons: HomeCoupon[];
  deals: HomeDealProduct[];
  marquee: Array<{ label: string; href: string }>;
  freeShippingThreshold: number;
};

export async function loadHomePromos(locale: string): Promise<HomePromosPayload> {
  const now = new Date();
  let sales: HomeSale[] = [];
  let campaigns: HomeCampaign[] = [];
  let coupons: HomeCoupon[] = [];
  let deals: HomeDealProduct[] = [];
  let freeShippingThreshold = brand.freeShippingThreshold;

  try {
    const [saleRows, campaignRows, couponRows, dealRows, storedThreshold] = await Promise.all([
      prisma.saleEvent.findMany({
        where: { isActive: true },
        orderBy: { discountPct: "desc" },
      }),
      prisma.promotionCampaign.findMany({
        where: { isActive: true },
        orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
      }),
      prisma.coupon.findMany({
        where: { status: "ACTIVE" },
        orderBy: { createdAt: "desc" },
        take: 8,
      }),
      prisma.product.findMany({
        where: {
          ...publishedProductWhere,
          comparePrice: { not: null },
        },
        include: {
          translations: { where: { locale } },
          images: { orderBy: { position: "asc" }, take: 1 },
        },
        orderBy: { updatedAt: "desc" },
        take: 8,
      }),
      getFreeShippingThreshold(),
    ]);

    if (Number.isFinite(storedThreshold) && storedThreshold >= 0) {
      freeShippingThreshold = storedThreshold;
    }

    sales = saleRows
      .filter((s) => isLive(s.startsAt, s.endsAt, now))
      .map((s) => ({
        slug: s.slug,
        name: pickL3(locale, s.nameAr, s.nameEn, s.nameHe),
        description: pickL3(locale, s.descAr, s.descEn, s.descHe),
        discountPct: s.discountPct,
        endsAt: s.endsAt?.toISOString() ?? null,
      }));

    campaigns = campaignRows
      .filter((c) => isLive(c.startsAt, c.endsAt, now))
      .map((c) => {
        const cfg = configCampaigns.find((x) => x.slug === c.slug);
        return {
          slug: c.slug,
          name: pickL3(locale, c.nameAr, c.nameEn, c.nameHe),
          blurb: cfg
            ? pickL3(locale, cfg.blurb.ar, cfg.blurb.en, cfg.blurb.he)
            : "",
          kind: c.kind,
          discountType: c.discountType,
          discountValue: Number(c.discountValue),
          minItemCount: c.minItemCount,
          minOrderAmount: c.minOrderAmount != null ? Number(c.minOrderAmount) : null,
          endsAt: c.endsAt?.toISOString() ?? null,
        };
      });

    coupons = couponRows
      .filter((c) => isLive(c.startsAt, c.expiresAt, now))
      .map((c) => {
        const cfg = configCoupons.find((x) => x.code === c.code);
        const isFreeShipping = c.discountType === "FREE_SHIPPING";
        return {
          code: c.code,
          description: isFreeShipping
            ? freeShippingCouponDescription(locale, freeShippingThreshold)
            : cfg
              ? pickL3(locale, cfg.descriptionL3.ar, cfg.descriptionL3.en, cfg.descriptionL3.he, c.description ?? "")
              : c.description ?? c.code,
          discountType: c.discountType,
          discountValue: Number(c.discountValue),
          minOrderAmount: isFreeShipping
            ? freeShippingThreshold
            : c.minOrderAmount != null
              ? Number(c.minOrderAmount)
              : null,
        };
      });

    deals = dealRows
      .filter((p) => p.comparePrice != null && Number(p.comparePrice) > Number(p.price))
      .map((p) => ({
        id: p.id,
        slug: p.slug,
        name: p.translations[0]?.name ?? p.slug,
        price: Number(p.price),
        comparePrice: Number(p.comparePrice),
        image: p.images[0]?.url ?? null,
      }));
  } catch {
    // DB unreachable — fall back to config so the home still showcases offers.
  }

  if (sales.length === 0 && campaigns.length === 0 && coupons.length === 0) {
    const fallback = configFallback(locale, freeShippingThreshold);
    sales = fallback.sales;
    campaigns = fallback.campaigns;
    coupons = fallback.coupons;
  }

  const marquee = [
    ...sales.map((s) => ({
      label: `${s.name} · −${s.discountPct}%`,
      href: s.slug === "shoes-flash" ? `/${locale}/category/shoes?onSale=true` : `/${locale}/products?onSale=true&sale=${encodeURIComponent(s.slug)}`,
    })),
    ...campaigns.map((c) => ({
      label: c.name,
      href: `/${locale}/products?campaign=${encodeURIComponent(c.slug)}`,
    })),
    ...coupons.map((c) => ({
      label: c.code,
      href: `/${locale}/checkout?coupon=${encodeURIComponent(c.code)}`,
    })),
    { label: "COD", href: `/${locale}/shipping` },
  ];

  return {
    sales,
    featuredSale: sales[0] ?? null,
    campaigns,
    coupons,
    deals,
    marquee,
    freeShippingThreshold,
  };
}
