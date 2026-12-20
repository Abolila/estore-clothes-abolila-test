export type StockVariant = {
  size: string | null;
  color: string | null;
  stock: number;
};

/** Stock for a size. When a color is chosen, only that color/size pair counts. */
export function stockForSize(
  variants: StockVariant[],
  size: string,
  color?: string | null,
): number {
  return variants
    .filter((v) => v.size === size && (!color || v.color === color))
    .reduce((sum, v) => sum + v.stock, 0);
}

/** Stock for a color. When a size is chosen, only that size/color pair counts. */
export function stockForColor(
  variants: StockVariant[],
  color: string,
  size?: string | null,
): number {
  return variants
    .filter((v) => v.color === color && (!size || v.size === size))
    .reduce((sum, v) => sum + v.stock, 0);
}

export function findVariant<T extends StockVariant>(
  variants: T[],
  size: string | null,
  color: string | null,
): T | undefined {
  return variants.find((v) => v.size === size && v.color === color);
}

/**
 * Demo catalog stock that is not uniform: some color/size pairs sell out
 * so the product page can cross out the unavailable option.
 */
export function demoVariantStock(
  baseStock: number,
  colorIndex: number,
  sizeIndex: number,
  sizeCount: number,
  colorCount: number,
  productIndex: number,
): number {
  if (baseStock <= 0) return 0;
  if (sizeCount <= 1 || colorCount <= 1) return baseStock;

  // Every fifth product: last size sold out in every color (notify-me path).
  if (productIndex % 5 === 0 && sizeIndex === sizeCount - 1) return 0;

  // First color cannot buy the last size; last color cannot buy the first size.
  if (colorIndex === 0 && sizeIndex === sizeCount - 1) return 0;
  if (colorIndex === colorCount - 1 && sizeIndex === 0) return 0;

  return baseStock;
}
