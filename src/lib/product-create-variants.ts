import { z } from "zod";

const HEX = /^#[0-9A-Fa-f]{6}$/;

export const createProductVariantSchema = z.object({
  size: z.string().trim().min(1).max(50),
  color: z.string().trim().min(1).max(50),
  colorHex: z
    .string()
    .regex(HEX, "Invalid color code")
    .optional()
    .nullable(),
  stock: z.number().int().min(0),
});

export const createProductVariantsSchema = z
  .array(createProductVariantSchema)
  .min(1, "At least one size and color variant is required");

export type CreateProductVariantInput = z.infer<typeof createProductVariantSchema>;

function skuPart(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "item"
  );
}

export function buildCreateVariantSku(slug: string, color: string, size: string): string {
  return `${skuPart(slug)}-${skuPart(color)}-${skuPart(size)}`;
}

export function uniqueCreateVariants(
  slug: string,
  variants: CreateProductVariantInput[],
): Array<CreateProductVariantInput & { sku: string }> {
  const seen = new Set<string>();
  const rows: Array<CreateProductVariantInput & { sku: string }> = [];

  for (const variant of variants) {
    const key = `${variant.size.toLowerCase()}::${variant.color.toLowerCase()}`;
    if (seen.has(key)) {
      throw new Error("DUPLICATE_VARIANT");
    }
    seen.add(key);
    rows.push({
      ...variant,
      colorHex: variant.colorHex ?? null,
      sku: buildCreateVariantSku(slug, variant.color, variant.size),
    });
  }

  return rows;
}
