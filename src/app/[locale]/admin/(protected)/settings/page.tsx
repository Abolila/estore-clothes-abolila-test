import { getTranslations } from "next-intl/server";
import { prisma } from "@/lib/prisma";
import { AdminPageGate } from "@/components/admin/AdminPageGate";
import { SettingsForm } from "./SettingsForm";

interface AdminSettingsPageProps {
  params: Promise<{ locale: string }>;
}

const SETTING_KEYS = [
  "store_name",
  "store_name_ar",
  "store_name_he",
  "store_email",
  "store_phone",
  "free_shipping_threshold",
];

export default async function AdminSettingsPage({ params }: AdminSettingsPageProps) {
  const { locale } = await params;
  const t = await getTranslations("admin");

  const [rows, zones] = await Promise.all([
    prisma.storeSetting.findMany({ where: { key: { in: SETTING_KEYS } } }),
    prisma.deliveryZone.findMany({ orderBy: { nameEn: "asc" } }),
  ]);
  const settings: Record<string, string> = {};
  for (const row of rows) settings[row.key] = row.value;

  return (
    <AdminPageGate locale={locale} route="settings">
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">{t("settings")}</h1>
        <SettingsForm
          locale={locale}
          initialSettings={settings}
          initialZones={zones.map((zone) => ({
            id: zone.id,
            slug: zone.slug,
            nameAr: zone.nameAr,
            nameEn: zone.nameEn,
            nameHe: zone.nameHe,
            baseRate: Number(zone.baseRate),
            estimatedDays: zone.estimatedDays,
          }))}
        />
      </div>
    </AdminPageGate>
  );
}
