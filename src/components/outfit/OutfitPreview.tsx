"use client";

import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  outfitPreviewClothingCount,
  selectOutfitPreviewPanels,
  type OutfitPreviewPiece,
} from "@/lib/outfit-preview";

export default function OutfitPreview({
  items,
  locale,
}: {
  items: OutfitPreviewPiece[];
  locale: string;
}) {
  const t = useTranslations("outfit");
  const panels = selectOutfitPreviewPanels(items);
  const count = outfitPreviewClothingCount(items);

  if (panels.length === 0) return null;

  return (
    <section
      className="mb-[21px] space-y-[13px]"
      data-testid="outfit-preview"
      aria-label={t("previewTitle")}
    >
      <div className="flex flex-wrap items-end justify-between gap-[8px]">
        <div>
          <h4 className="font-medium text-[16px]">{t("previewTitle")}</h4>
          <p className="text-sm text-primary-600">{t("previewNote")}</p>
        </div>
        <p className="text-sm text-primary-600" data-testid="outfit-preview-count">
          {t("previewCount", { count })}
        </p>
      </div>

      <ul
        className="grid grid-cols-3 gap-[8px] md:gap-[13px]"
        data-testid="outfit-preview-panels"
      >
        {panels.map((item) => (
          <li key={item.id}>
            <Link
              href={`/${locale}/products/${item.slug}`}
              className="block overflow-hidden rounded-xl border border-primary-200 bg-white"
            >
              <div className="relative aspect-[3/4] bg-white">
                {item.image ? (
                  <Image
                    src={item.image}
                    alt={item.name}
                    fill
                    className="object-contain p-[8px]"
                    sizes="(max-width: 768px) 33vw, 220px"
                  />
                ) : null}
              </div>
              <p className="border-t border-primary-100 px-[8px] py-[8px] text-xs uppercase tracking-wide text-primary-600">
                {t(`slots.${item.outfitSlot}`)}
              </p>
            </Link>
          </li>
        ))}
      </ul>

      <p
        className="rounded-lg border border-primary-200 bg-primary-50 px-[13px] py-[8px] text-sm text-primary-700"
        data-testid="outfit-preview-animation-off"
      >
        {t("animationOff")}
      </p>
    </section>
  );
}
