/**
 * Unit checks for sales-optimization helpers.
 * Run: pnpm exec tsx scripts/sales-optimization-unit.ts
 */
import { suggestOutfits, productToOutfitItem } from "../src/lib/outfit";
import { normalizeWhatsAppNumber, buildWhatsAppUrl } from "../src/lib/whatsapp";
import { saleHref, campaignHref } from "../src/lib/promo-links";
import { formatPrice, normalizeArabic } from "../src/lib/utils";
import { demoProducts, localizeCatalogTerm } from "../src/config/store.config";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const failures: string[] = [];
function assert(name: string, cond: boolean) {
  if (!cond) failures.push(name);
}

assert("rejects placeholder whatsapp", normalizeWhatsAppNumber("971XXXXXXXX") === null);
assert("accepts configured digits", normalizeWhatsAppNumber("970599000000") === "970599000000");
assert("sale shoes href", saleHref("en", "shoes-flash").includes("/category/shoes"));
assert("sale generic href uses onSale", saleHref("ar", "season-edit").includes("onSale=true"));
assert("campaign href keeps slug", campaignHref("he", "buy-3-save-10").includes("campaign=buy-3-save-10"));
assert("arabic taa", normalizeArabic("عباية") === normalizeArabic("عبايه"));
assert("arabic alef", normalizeArabic("أحمد") === normalizeArabic("احمد"));
assert("arabic cotton label", localizeCatalogTerm("cotton", "ar") === "قطن");
assert("hebrew white color", localizeCatalogTerm("White", "he") === "לבן");
assert("care label arabic", localizeCatalogTerm("Follow garment care label", "ar").includes("العناية"));

const item = productToOutfitItem({
  id: "1",
  slug: "tee",
  price: "177" as unknown as number,
  outfitSlot: "shirt",
  styleTags: "[]",
  occasionTags: "[]",
  translations: [{ name: "Tee" }],
  images: [{ url: "/x.jpg" }],
  variants: [{ colorHex: "#000", stock: 2 }],
});
assert("outfit item price is numeric", item?.price === 177);

const looks = suggestOutfits(
  [
    { id: "a", slug: "a", name: "A", price: "301" as unknown as number, outfitSlot: "shirt", colorHex: "#000", styleTags: ["classic"], occasionTags: ["casual"] },
    { id: "b", slug: "b", name: "B", price: "225" as unknown as number, outfitSlot: "trousers", colorHex: "#111", styleTags: ["classic"], occasionTags: ["casual"] },
    { id: "c", slug: "c", name: "C", price: "177" as unknown as number, outfitSlot: "shoes", colorHex: "#222", styleTags: ["classic"], occasionTags: ["casual"] },
  ],
  { gender: "men", occasions: ["casual"], styles: ["classic"], limit: 1 },
);
assert("outfit total adds numbers", looks[0]?.totalPrice === 301 + 225 + 177);
assert("whatsapp url null for placeholder env path", buildWhatsAppUrl("general", "en", "971XXXXXXXX") === null);
assert("english price uses english locale", /₪|ILS/.test(formatPrice(82, "en")) && !/[٠-٩]/.test(formatPrice(82, "en")));
const pima = demoProducts.find((p) => p.slug === "demo-men-tshirt-003");
assert("arabic pima name has no english casual", Boolean(pima && !/\bcasual\b/i.test(pima.name.ar)));
assert("hebrew pima description has no english cotton", Boolean(pima && !/\bcotton\b/i.test(pima.description.he)));
const bootHash = createHash("md5").update(readFileSync("public/images/products/real/boot-1.jpg")).digest("hex");
assert("boot-3 matches boot photo", createHash("md5").update(readFileSync("public/images/products/real/boot-3.jpg")).digest("hex") === bootHash);
assert("tshirt-3 matches replacement tee", createHash("md5").update(readFileSync("public/images/products/real/tshirt-3.jpg")).digest("hex") === createHash("md5").update(readFileSync("public/images/products/real/tshirt-2.jpg")).digest("hex"));

if (failures.length) {
  console.error("sales-optimization-unit failed:", failures.join(", "));
  process.exit(1);
}
console.log("sales-optimization-unit: ok");
