/**
 * Idempotent upsert of coupons, campaigns, sale events, and auto-discounts
 * from store.config — safe on a live DB that already has a full catalog.
 */
import type { PrismaClient } from "@prisma/client";
import {
  autoDiscounts,
  campaigns,
  coupons,
  HOMEPAGE_CAMPAIGN_SETTING_KEY,
  saleEvents,
} from "../src/config/store.config";
import { defaultHomepageCampaignRecord } from "../src/lib/homepage-campaign";

export async function ensurePromos(prisma: PrismaClient) {
  const now = new Date();

  for (const c of coupons) {
    await prisma.coupon.upsert({
      where: { code: c.code },
      update: {
        description: c.description,
        discountType: c.discountType,
        discountValue: c.discountValue,
        minOrderAmount: c.minOrderAmount,
        firstOrderOnly: c.firstOrderOnly,
        status: "ACTIVE",
      },
      create: {
        code: c.code,
        description: c.description,
        discountType: c.discountType,
        discountValue: c.discountValue,
        minOrderAmount: c.minOrderAmount,
        firstOrderOnly: c.firstOrderOnly,
        status: "ACTIVE",
      },
    });
  }

  for (const k of campaigns) {
    const endsAt = new Date(now.getTime() + 45 * 24 * 60 * 60 * 1000);
    await prisma.promotionCampaign.upsert({
      where: { slug: k.slug },
      update: {
        nameAr: k.name.ar,
        nameEn: k.name.en,
        nameHe: k.name.he,
        kind: k.kind,
        discountType: k.discountType,
        discountValue: k.discountValue,
        minItemCount: "minItemCount" in k ? (k.minItemCount ?? null) : null,
        minOrderAmount: "minOrderAmount" in k ? (k.minOrderAmount ?? null) : null,
        isActive: true,
        priority: k.priority ?? 0,
        startsAt: now,
        endsAt,
        stackGroup: "campaign",
        stackable: true,
      },
      create: {
        slug: k.slug,
        nameAr: k.name.ar,
        nameEn: k.name.en,
        nameHe: k.name.he,
        kind: k.kind,
        discountType: k.discountType,
        discountValue: k.discountValue,
        minItemCount: "minItemCount" in k ? (k.minItemCount ?? null) : null,
        minOrderAmount: "minOrderAmount" in k ? (k.minOrderAmount ?? null) : null,
        isActive: true,
        priority: k.priority ?? 0,
        startsAt: now,
        endsAt,
        stackGroup: "campaign",
        stackable: true,
      },
    });
  }

  for (const s of saleEvents) {
    const endsAt = new Date(now.getTime() + s.days * 24 * 60 * 60 * 1000);
    await prisma.saleEvent.upsert({
      where: { slug: s.slug },
      update: {
        nameAr: s.name.ar,
        nameEn: s.name.en,
        nameHe: s.name.he,
        descAr: s.desc.ar,
        descEn: s.desc.en,
        descHe: s.desc.he,
        discountPct: s.discountPct,
        isActive: true,
        startsAt: now,
        endsAt,
      },
      create: {
        slug: s.slug,
        nameAr: s.name.ar,
        nameEn: s.name.en,
        nameHe: s.name.he,
        descAr: s.desc.ar,
        descEn: s.desc.en,
        descHe: s.desc.he,
        discountPct: s.discountPct,
        isActive: true,
        startsAt: now,
        endsAt,
        categoryIds: [],
        productIds: [],
      },
    });
  }

  for (const a of autoDiscounts) {
    const existing = await prisma.autoDiscount.findFirst({ where: { name: a.name } });
    if (existing) {
      await prisma.autoDiscount.update({
        where: { id: existing.id },
        data: {
          description: a.description,
          discountType: a.discountType,
          discountValue: a.discountValue,
          condition: a.condition,
          conditionValue: a.conditionValue,
          isActive: true,
          priority: a.priority,
        },
      });
    } else {
      await prisma.autoDiscount.create({
        data: {
          name: a.name,
          description: a.description,
          discountType: a.discountType,
          discountValue: a.discountValue,
          condition: a.condition,
          conditionValue: a.conditionValue,
          isActive: true,
          stackable: a.discountType === "FREE_SHIPPING",
          priority: a.priority,
        },
      });
    }
  }

  const existingCampaign = await prisma.storeSetting.findUnique({
    where: { key: HOMEPAGE_CAMPAIGN_SETTING_KEY },
  });
  if (!existingCampaign?.value) {
    await prisma.storeSetting.create({
      data: {
        key: HOMEPAGE_CAMPAIGN_SETTING_KEY,
        value: JSON.stringify(defaultHomepageCampaignRecord()),
      },
    });
  }

  return {
    coupons: coupons.length,
    campaigns: campaigns.length,
    saleEvents: saleEvents.length,
    autoDiscounts: autoDiscounts.length,
  };
}
