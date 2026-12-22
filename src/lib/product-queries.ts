import type { Prisma } from "@prisma/client";

/** Products visible on the storefront. */
export const publishedProductWhere: Prisma.ProductWhereInput = {
  status: "ACTIVE",
};

export function isPublishedProductStatus(status: string | null | undefined): boolean {
  return status === "ACTIVE";
}