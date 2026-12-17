import { prisma } from "@/lib/prisma";

/** Default stack rules — admin can change via discount matrix UI. */
const DEFAULT_RULES: Array<{
  sourceGroup: string;
  targetGroup: string;
  allowStack: boolean;
}> = [
  { sourceGroup: "coupon", targetGroup: "campaign", allowStack: true },
  { sourceGroup: "coupon", targetGroup: "auto", allowStack: false },
  { sourceGroup: "campaign", targetGroup: "campaign", allowStack: true },
  { sourceGroup: "campaign", targetGroup: "auto", allowStack: true },
  { sourceGroup: "auto", targetGroup: "auto", allowStack: false },
  { sourceGroup: "sale", targetGroup: "campaign", allowStack: true },
  { sourceGroup: "sale", targetGroup: "coupon", allowStack: false },
];

export async function ensureDiscountMatrix(): Promise<void> {
  const count = await prisma.discountMatrixRule.count();
  if (count > 0) return;
  for (const rule of DEFAULT_RULES) {
    await prisma.discountMatrixRule.create({ data: rule });
  }
}