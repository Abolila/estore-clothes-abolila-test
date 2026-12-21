import { prisma } from "@/lib/prisma";

export type DeliveryQuoteInput = {
  zoneId?: string | null;
  zoneSlug?: string | null;
  cityId?: string | null;
  cityName?: string | null;
  area?: string | null;
  addressLine?: string | null;
};

export type DeliveryQuoteResult = {
  deliveryFee: number;
  /** VAT/tax % configured on the delivery zone (0 = none). */
  taxRate: number;
  zoneId: string | null;
  zoneSlug: string | null;
  cityId: string | null;
  matchedRuleId: string | null;
  source: "city_rate" | "address_rule" | "zone_base" | "none";
};

function toNumber(value: unknown): number {
  if (value == null) return 0;
  if (typeof value === "number") return value;
  if (typeof value === "string") return parseFloat(value) || 0;
  if (typeof value === "object" && value !== null && "toNumber" in value) {
    return (value as { toNumber: () => number }).toNumber();
  }
  return Number(value) || 0;
}

/** Resolve COD delivery fee from editable zone, city, and address rules (no hardcoded city prices). */
export async function quoteDeliveryFee(
  input: DeliveryQuoteInput,
): Promise<DeliveryQuoteResult> {
  const empty: DeliveryQuoteResult = {
    deliveryFee: 0,
    taxRate: 0,
    zoneId: null,
    zoneSlug: null,
    cityId: null,
    matchedRuleId: null,
    source: "none",
  };

  let zone = input.zoneId
    ? await prisma.deliveryZone.findFirst({
        where: { id: input.zoneId, isActive: true },
        include: {
          cities: { where: { isActive: true } },
          addressRules: { where: { isActive: true } },
        },
      })
    : null;

  if (!zone && input.zoneSlug) {
    zone = await prisma.deliveryZone.findFirst({
      where: { slug: input.zoneSlug, isActive: true },
      include: {
        cities: { where: { isActive: true } },
        addressRules: { where: { isActive: true } },
      },
    });
  }

  if (!zone) return empty;

  const haystack = [input.area, input.addressLine, input.cityName]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  if (haystack) {
    for (const rule of zone.addressRules) {
      const needle = rule.matchValue.toLowerCase();
      const matches =
        rule.matchType === "area_contains"
          ? haystack.includes(needle)
          : rule.matchType === "address_contains"
            ? haystack.includes(needle)
            : false;
      if (matches) {
        return {
          deliveryFee: toNumber(rule.rate),
          zoneId: zone.id,
          taxRate: toNumber(zone.taxRate),
    zoneSlug: zone.slug,
          cityId: null,
          matchedRuleId: rule.id,
          source: "address_rule",
        };
      }
    }
  }

  let city = input.cityId
    ? zone.cities.find((c) => c.id === input.cityId)
    : undefined;

  if (!city && input.cityName) {
    const name = input.cityName.toLowerCase();
    city = zone.cities.find(
      (c) =>
        c.nameEn.toLowerCase() === name ||
        c.nameAr === input.cityName ||
        c.nameHe === input.cityName,
    );
  }

  if (city?.rate != null) {
    return {
      deliveryFee: toNumber(city.rate),
      zoneId: zone.id,
      taxRate: toNumber(zone.taxRate),
    zoneSlug: zone.slug,
      cityId: city.id,
      matchedRuleId: null,
      source: "city_rate",
    };
  }

  return {
    deliveryFee: toNumber(zone.baseRate),
    zoneId: zone.id,
    taxRate: toNumber(zone.taxRate),
    zoneSlug: zone.slug,
    cityId: city?.id ?? null,
    matchedRuleId: null,
    source: "zone_base",
  };
}

export function computeOrderTotal(input: {
  subtotal: number;
  discount: number;
  shipping: number;
  giftWrap: number;
  taxAmount?: number;
}): number {
  const total =
    input.subtotal -
    input.discount +
    input.shipping +
    input.giftWrap +
    (input.taxAmount ?? 0);
  return Math.max(0, Math.round(total * 100) / 100);
}