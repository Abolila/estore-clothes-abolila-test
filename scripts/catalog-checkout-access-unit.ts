/**
 * Unit checks for published-product reads, checkout quantity, and create variants.
 * Run: pnpm exec tsx scripts/catalog-checkout-access-unit.ts
 */
import { canAccessAdminRoute, hasPermission } from "../src/lib/permissions";
import {
  isPublishedProductStatus,
  publishedProductWhere,
} from "../src/lib/product-queries";
import {
  createProductVariantsSchema,
  uniqueCreateVariants,
} from "../src/lib/product-create-variants";

const failures: string[] = [];

function assert(name: string, cond: boolean) {
  if (!cond) failures.push(name);
}

assert("published filter is ACTIVE", publishedProductWhere.status === "ACTIVE");
assert("ACTIVE is published", isPublishedProductStatus("ACTIVE"));
assert("DRAFT is not published", !isPublishedProductStatus("DRAFT"));
assert("ARCHIVED is not published", !isPublishedProductStatus("ARCHIVED"));

assert("STAFF lacks orders.view", !hasPermission("STAFF", "orders.view"));
assert("STAFF blocked from orders route", !canAccessAdminRoute("STAFF", "orders"));
assert("ADMIN can open orders route", canAccessAdminRoute("ADMIN", "orders"));

const emptyVariants = createProductVariantsSchema.safeParse([]);
assert("empty variants rejected", !emptyVariants.success);

const missingColor = createProductVariantsSchema.safeParse([
  { size: "M", color: "", stock: 1 },
]);
assert("blank color rejected", !missingColor.success);

const parsed = createProductVariantsSchema.parse([
  { size: "M", color: "Black", colorHex: "#111111", stock: 2 },
  { size: "L", color: "Black", colorHex: "#111111", stock: 2 },
]);
const rows = uniqueCreateVariants("studio-hoodie", parsed);
assert("creates one row per size", rows.length === 2);
assert("sku includes size and color", rows[0].sku.includes("black") && rows[0].sku.includes("m"));

let duplicateRejected = false;
try {
  uniqueCreateVariants("studio-hoodie", [
    { size: "M", color: "Black", stock: 1 },
    { size: "m", color: "black", stock: 1 },
  ]);
} catch (error) {
  duplicateRejected = error instanceof Error && error.message === "DUPLICATE_VARIANT";
}
assert("duplicate size/color rejected", duplicateRejected);

if (failures.length) {
  console.error("catalog-checkout-access-unit FAIL", failures);
  process.exit(1);
}
console.log("catalog-checkout-access-unit: all checks passed");
