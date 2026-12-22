import { prisma } from "@/lib/prisma";
import { publishedProductWhere } from "@/lib/product-queries";
import { loadBestSellers } from "@/lib/best-sellers";
import {
  HOME_CATEGORY_ORDER,
  campaignHref,
  isCatalogPhoto,
  loadHomepageCampaignRecord,
  localizeHomepageCampaign,
  type HomeCategoryKey,
  type LocalizedHomepageCampaign,
} from "@/lib/homepage-campaign";

export type HomeCategoryCard = {
  key: HomeCategoryKey;
  href: string;
  image: string;
};

export type HomeBestseller = {
  id: string;
  slug: string;
  price: number;
  comparePrice: number | null;
  translations: { locale?: string; name: string; description?: string | null }[];
  images: { url: string; alt?: string | null }[];
  variants: {
    id?: string;
    stock: number;
    color?: string | null;
    colorHex?: string | null;
    size?: string | null;
  }[];
};

function productInStock(variants: { stock: number }[]): boolean {
  return variants.some((variant) => variant.stock > 0);
}

async function loadCategoryCards(
  locale: string,
  campaign: LocalizedHomepageCampaign,
): Promise<HomeCategoryCard[]> {
  const cards: HomeCategoryCard[] = [];

  for (const key of HOME_CATEGORY_ORDER) {
    let image = campaign.categoryImages[key];
    if (!isCatalogPhoto(image)) {
      try {
        const product = await prisma.product.findFirst({
          where: {
            ...publishedProductWhere,
            category: { slug: key },
            images: { some: {} },
          },
          include: { images: { orderBy: { position: "asc" }, take: 3 } },
          orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
        });
        const photo = product?.images.find((row) => isCatalogPhoto(row.url))?.url;
        if (photo) image = photo;
      } catch {
        /* keep campaign fallback */
      }
    }
    if (!isCatalogPhoto(image)) continue;
    cards.push({
      key,
      href: `/${locale}/category/${key}`,
      image,
    });
  }

  return cards;
}

export async function loadHomepage(locale: string): Promise<{
  campaign: LocalizedHomepageCampaign;
  shopHref: string;
  categories: HomeCategoryCard[];
  bestsellers: HomeBestseller[];
}> {
  const record = await loadHomepageCampaignRecord();
  const campaign = localizeHomepageCampaign(record, locale);
  const shopHref = campaignHref(locale, campaign.href);

  let categories: HomeCategoryCard[] = [];
  let bestsellers: HomeBestseller[] = [];

  try {
    categories = await loadCategoryCards(locale, campaign);
  } catch {
    categories = HOME_CATEGORY_ORDER.filter((key) => isCatalogPhoto(campaign.categoryImages[key])).map(
      (key) => ({
        key,
        href: `/${locale}/category/${key}`,
        image: campaign.categoryImages[key],
      }),
    );
  }

  try {
    const loaded = await loadBestSellers(locale, 12);
    bestsellers = loaded.products
      .filter((product) => productInStock(product.variants))
      .filter((product) => product.images.some((image) => isCatalogPhoto(image.url) || Boolean(image.url)))
      .slice(0, 8);
  } catch {
    bestsellers = [];
  }

  return { campaign, shopHref, categories, bestsellers };
}
