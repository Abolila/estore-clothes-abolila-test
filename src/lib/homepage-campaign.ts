import {
  HOMEPAGE_CAMPAIGN_SETTING_KEY,
  homepageCampaign as defaultHomepageCampaign,
  type L3,
} from "@/config/store.config";
import { prisma } from "@/lib/prisma";

export const HOME_CATEGORY_ORDER = ["women", "men", "kids", "shoes"] as const;
export type HomeCategoryKey = (typeof HOME_CATEGORY_ORDER)[number];

export type HomepageCampaignRecord = {
  title: L3;
  subtitle: L3;
  ctaLabel: L3;
  href: string;
  heroImages: string[];
  categoryImages: Record<HomeCategoryKey, string>;
};

export type LocalizedHomepageCampaign = {
  title: string;
  subtitle: string;
  ctaLabel: string;
  href: string;
  heroImages: string[];
  categoryImages: Record<HomeCategoryKey, string>;
};

function isL3(value: unknown): value is L3 {
  if (!value || typeof value !== "object") return false;
  const row = value as Record<string, unknown>;
  return typeof row.ar === "string" && typeof row.en === "string" && typeof row.he === "string";
}

function cleanText(value: string, max = 240): string {
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

function isSafeImagePath(value: string): boolean {
  return (
    (value.startsWith("/images/") || value.startsWith("/uploads/")) &&
    !value.includes("..") &&
    !value.includes("\\")
  );
}

function isSafeHref(value: string): boolean {
  return value.startsWith("/") && !value.startsWith("//") && !value.includes("://");
}

function pickL3(locale: string, labels: L3): string {
  if (locale === "ar") return labels.ar || labels.en || labels.he;
  if (locale === "he") return labels.he || labels.en || labels.ar;
  return labels.en || labels.ar || labels.he;
}

export function defaultHomepageCampaignRecord(): HomepageCampaignRecord {
  return {
    title: { ...defaultHomepageCampaign.title },
    subtitle: { ...defaultHomepageCampaign.subtitle },
    ctaLabel: { ...defaultHomepageCampaign.ctaLabel },
    href: defaultHomepageCampaign.href,
    heroImages: [...defaultHomepageCampaign.heroImages],
    categoryImages: { ...defaultHomepageCampaign.categoryImages },
  };
}

export function parseHomepageCampaign(raw: unknown): HomepageCampaignRecord {
  const fallback = defaultHomepageCampaignRecord();
  if (!raw || typeof raw !== "object") return fallback;
  const data = raw as Record<string, unknown>;

  const title = isL3(data.title)
    ? {
        ar: cleanText(data.title.ar) || fallback.title.ar,
        en: cleanText(data.title.en) || fallback.title.en,
        he: cleanText(data.title.he) || fallback.title.he,
      }
    : fallback.title;
  const subtitle = isL3(data.subtitle)
    ? {
        ar: cleanText(data.subtitle.ar, 400) || fallback.subtitle.ar,
        en: cleanText(data.subtitle.en, 400) || fallback.subtitle.en,
        he: cleanText(data.subtitle.he, 400) || fallback.subtitle.he,
      }
    : fallback.subtitle;
  const ctaLabel = isL3(data.ctaLabel)
    ? {
        ar: cleanText(data.ctaLabel.ar, 40) || fallback.ctaLabel.ar,
        en: cleanText(data.ctaLabel.en, 40) || fallback.ctaLabel.en,
        he: cleanText(data.ctaLabel.he, 40) || fallback.ctaLabel.he,
      }
    : fallback.ctaLabel;

  const href =
    typeof data.href === "string" && isSafeHref(data.href.trim())
      ? data.href.trim()
      : fallback.href;

  const heroImages = Array.isArray(data.heroImages)
    ? data.heroImages
        .filter((src): src is string => typeof src === "string")
        .map((src) => src.trim())
        .filter(isSafeImagePath)
        .slice(0, 6)
    : fallback.heroImages;

  const categorySource =
    data.categoryImages && typeof data.categoryImages === "object"
      ? (data.categoryImages as Record<string, unknown>)
      : {};
  const categoryImages = { ...fallback.categoryImages };
  for (const key of HOME_CATEGORY_ORDER) {
    const value = categorySource[key];
    if (typeof value === "string" && isSafeImagePath(value.trim())) {
      categoryImages[key] = value.trim();
    }
  }

  return {
    title,
    subtitle,
    ctaLabel,
    href,
    heroImages: heroImages.length > 0 ? heroImages : fallback.heroImages,
    categoryImages,
  };
}

export function localizeHomepageCampaign(
  record: HomepageCampaignRecord,
  locale: string,
): LocalizedHomepageCampaign {
  return {
    title: pickL3(locale, record.title),
    subtitle: pickL3(locale, record.subtitle),
    ctaLabel: pickL3(locale, record.ctaLabel),
    href: record.href,
    heroImages: record.heroImages,
    categoryImages: record.categoryImages,
  };
}

const PREVIOUS_CATEGORY_DEFAULTS = {
  men: "/images/products/real/jacket-2.jpg",
  kids: "/images/products/real/hoodie-3.jpg",
} as const;

/** Replace the earlier Men/Kids defaults that did not match those departments. */
function withDepartmentCategoryPhotos(record: HomepageCampaignRecord): HomepageCampaignRecord {
  const fallback = defaultHomepageCampaignRecord();
  const categoryImages = { ...record.categoryImages };
  if (categoryImages.men === PREVIOUS_CATEGORY_DEFAULTS.men) {
    categoryImages.men = fallback.categoryImages.men;
  }
  if (categoryImages.kids === PREVIOUS_CATEGORY_DEFAULTS.kids) {
    categoryImages.kids = fallback.categoryImages.kids;
  }
  return { ...record, categoryImages };
}

export async function loadHomepageCampaignRecord(): Promise<HomepageCampaignRecord> {
  try {
    const row = await prisma.storeSetting.findUnique({
      where: { key: HOMEPAGE_CAMPAIGN_SETTING_KEY },
    });
    if (!row?.value) return defaultHomepageCampaignRecord();
    return withDepartmentCategoryPhotos(parseHomepageCampaign(JSON.parse(row.value)));
  } catch {
    return defaultHomepageCampaignRecord();
  }
}

export async function saveHomepageCampaignRecord(
  record: HomepageCampaignRecord,
): Promise<HomepageCampaignRecord> {
  const parsed = parseHomepageCampaign(record);
  await prisma.storeSetting.upsert({
    where: { key: HOMEPAGE_CAMPAIGN_SETTING_KEY },
    update: { value: JSON.stringify(parsed) },
    create: { key: HOMEPAGE_CAMPAIGN_SETTING_KEY, value: JSON.stringify(parsed) },
  });
  return parsed;
}

export function campaignHref(locale: string, href: string): string {
  const path = isSafeHref(href) ? href : defaultHomepageCampaign.href;
  if (path === "/") return `/${locale}`;
  return `/${locale}${path.startsWith("/") ? path : `/${path}`}`;
}

export function isCatalogPhoto(url: string | null | undefined): boolean {
  if (!url) return false;
  return /\.(jpe?g|png|webp)(\?|$)/i.test(url) && !url.toLowerCase().endsWith(".svg");
}
