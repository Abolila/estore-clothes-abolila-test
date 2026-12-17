import type { DiscountResult } from "@/lib/discounts";

export function discountSourceGroup(result: DiscountResult): string {
  if (result.type === "coupon") return "coupon";
  if (result.type === "sale") return "sale";
  if (result.type === "campaign") return "campaign";
  return "auto";
}