import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/api-auth";

const SETTING_KEYS = [
  "store_name",
  "store_name_ar",
  "store_name_he",
  "store_email",
  "store_phone",
  "free_shipping_threshold",
] as const;

export async function GET() {
  const auth = await requirePermission("settings.view");
  if (auth instanceof NextResponse) return auth;

  const rows = await prisma.storeSetting.findMany({
    where: { key: { in: [...SETTING_KEYS] } },
  });
  const settings: Record<string, string> = {};
  for (const row of rows) settings[row.key] = row.value;
  return NextResponse.json({ settings });
}

export async function PATCH(request: NextRequest) {
  const auth = await requirePermission("settings.edit");
  if (auth instanceof NextResponse) return auth;

  const body = (await request.json()) as Record<string, unknown>;
  const updates: Array<{ key: string; value: string }> = [];
  for (const key of SETTING_KEYS) {
    if (body[key] === undefined) continue;
    const value = String(body[key] ?? "").trim();
    if (key === "free_shipping_threshold") {
      const n = Number(value);
      if (!Number.isFinite(n) || n < 0) {
        return NextResponse.json({ error: "Invalid free shipping threshold" }, { status: 400 });
      }
      updates.push({ key, value: String(n) });
      continue;
    }
    updates.push({ key, value });
  }

  for (const row of updates) {
    await prisma.storeSetting.upsert({
      where: { key: row.key },
      update: { value: row.value },
      create: { key: row.key, value: row.value },
    });
  }

  const threshold = updates.find((row) => row.key === "free_shipping_threshold");
  if (threshold) {
    const amount = Number(threshold.value);
    await prisma.autoDiscount.updateMany({
      where: { discountType: "FREE_SHIPPING" },
      data: { conditionValue: amount },
    });
    await prisma.coupon.updateMany({
      where: { discountType: "FREE_SHIPPING" },
      data: { minOrderAmount: amount },
    });
  }

  const rows = await prisma.storeSetting.findMany({
    where: { key: { in: [...SETTING_KEYS] } },
  });
  const settings: Record<string, string> = {};
  for (const row of rows) settings[row.key] = row.value;
  return NextResponse.json({ settings });
}
