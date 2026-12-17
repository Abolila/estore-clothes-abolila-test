import type { Prisma } from "@prisma/client";

/** Products visible on the storefront. */
export const publishedProductWhere: Prisma.ProductWhereInput = {
  status: "ACTIVE",
};