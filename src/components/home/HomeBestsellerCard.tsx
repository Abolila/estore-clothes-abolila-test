"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { formatPrice } from "@/lib/utils";
import { addToCart } from "@/lib/cart";
import type { HomeBestseller } from "@/lib/load-homepage";

export default function HomeBestsellerCard({
  product,
  locale,
}: {
  product: HomeBestseller;
  locale: string;
}) {
  const t = useTranslations("common");
  const translation =
    product.translations.find((row) => row.locale === locale) || product.translations[0];
  const name = translation?.name || product.slug;
  const image = product.images.find((row) => row.url)?.url;
  const inStockVariants = product.variants.filter((variant) => variant.stock > 0);
  const sizes = Array.from(
    new Set(inStockVariants.map((variant) => variant.size).filter((size): size is string => Boolean(size))),
  );
  const defaultVariant = inStockVariants[0] ?? product.variants[0];
  const soldOut = inStockVariants.length === 0;

  const handleQuickAdd = (event: React.MouseEvent) => {
    event.preventDefault();
    if (soldOut || !defaultVariant?.id) return;
    addToCart({
      variantId: defaultVariant.id,
      productId: product.id,
      productSlug: product.slug,
      name,
      price: product.price,
      image: image ?? "",
      size: defaultVariant.size ?? undefined,
      color: defaultVariant.color ?? undefined,
      colorHex: defaultVariant.colorHex ?? undefined,
      maxStock: defaultVariant.stock,
    });
  };

  return (
    <article className="flex h-full min-w-[220px] flex-1 snap-start flex-col">
      <Link href={`/${locale}/products/${product.slug}`} className="group flex flex-1 flex-col">
        <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-neutral-100">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={image}
              alt={name}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : null}
        </div>
        <div className="mt-3 flex flex-1 flex-col gap-1">
          <h3 className="line-clamp-2 text-sm font-medium text-black group-hover:underline">{name}</h3>
          <p className="font-semibold text-black">{formatPrice(product.price, locale)}</p>
          <p className="line-clamp-2 min-h-[2rem] text-xs text-neutral-600">
            {sizes.length > 0 ? `${t("availableSizes")}: ${sizes.join(" · ")}` : "\u00a0"}
          </p>
        </div>
      </Link>
      <button
        type="button"
        onClick={handleQuickAdd}
        disabled={soldOut}
        className="btn-touch mt-3 box-border h-11 w-full shrink-0 rounded-full bg-black px-4 py-2 text-sm font-semibold text-white hover:bg-neutral-800 disabled:cursor-not-allowed disabled:bg-neutral-300 disabled:text-neutral-600"
      >
        {soldOut ? t("outOfStock") : t("quickAdd")}
      </button>
    </article>
  );
}
