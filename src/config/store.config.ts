/**
 * SINGLE SOURCE OF TRUTH for store configuration + demo data.
 * Pure data (no React / no Prisma imports) so pages, API code, the seed and the
 * image generator can all import it. Change values here — do not hardcode them elsewhere.
 * Secrets never go here (use .env). Runtime overrides via env are noted per field.
 */

export type L3 = { ar: string; en: string; he: string };

const env = (k: string, d = "") => (typeof process !== "undefined" ? process.env[k] : undefined) ?? d;

// ───────── Brand ─────────
export const brand = {
  name: { ar: "أبوليلى", en: "AboLila", he: "אבוליילי" } as L3,
  legacyEnglishName: "ABOLILA STORE",
  currency: "ILS",
  currencySymbol: "₪",
  paymentMethod: "COD" as const, // cash on delivery only
  freeShippingThreshold: 350,
  giftWrapPrice: 10,
  allowGuestCheckout: true,
  requirePhone: true,
  phonePrefixes: ["+970", "+972"],
  locales: ["ar", "en", "he"] as const,
  rtlLocales: ["ar", "he"] as const,
  defaultLocale: "ar",
};

// ───────── Contact / social (env overrides; empty = not shown) ─────────
export const contact = {
  whatsapp: env("NEXT_PUBLIC_WHATSAPP_NUMBER", "970599000000"), // no "+"
  email: env("NEXT_PUBLIC_STORE_EMAIL", ""),
  phone: env("NEXT_PUBLIC_STORE_PHONE", ""),
};
export const social = {
  instagram: env("NEXT_PUBLIC_INSTAGRAM_URL", ""),
  facebook: env("NEXT_PUBLIC_FACEBOOK_URL", ""),
  tiktok: env("NEXT_PUBLIC_TIKTOK_URL", ""),
};

// ───────── Design tokens used by generated imagery (see docs/design-system.md) ─────────
export const palette = { ink: "#111111", ground: "#FAFAFA", tint: "#F0F0F0", border: "#E5E5E5", muted: "#5C5C5C" };
export const goldenRatio = 1.618;

// ───────── Home page content (images live in public/) ─────────
export const hero = {
  scenes: [
    { src: "/images/hero/scene-studio.svg" },
    { src: "/images/hero/scene-arches.svg" },
    { src: "/images/hero/scene-shoe.svg" },
  ],
  marqueeKeys: ["men", "women", "kids", "shoes"],
};
export const homeCategories = ["men", "women", "kids", "shoes"].map((key) => ({
  key,
  image: `/images/categories/${key}.svg`,
}));

// ───────── Delivery regions (West Bank / Jerusalem / Inside Israel) ─────────
export const regions = [
  { slug: "west-bank", name: { ar: "الضفة الغربية", en: "West Bank", he: "הגדה המערבית" } as L3, baseRate: 20, estimatedDays: 2, taxRate: 0 },
  { slug: "jerusalem", name: { ar: "القدس", en: "Jerusalem", he: "ירושלים" } as L3, baseRate: 30, estimatedDays: 3, taxRate: 17 },
  { slug: "israel", name: { ar: "الداخل (إسرائيل)", en: "Inside Israel", he: "ישראל" } as L3, baseRate: 40, estimatedDays: 4, taxRate: 17 },
];

export const deliveryCompanies = [
  { nameAr: "توصيل الشمال", nameEn: "North Express", nameHe: "משלוחי הצפון", fee: 15, sortOrder: 1 },
  { nameAr: "سريع القدس", nameEn: "Quds Fast", nameHe: "קודס מהיר", fee: 18, sortOrder: 2 },
  { nameAr: "بريد الداخل", nameEn: "Inside Post", nameHe: "דואר פנים", fee: 22, sortOrder: 3 },
];

// ───────── Categories ─────────
export const categories = [
  { slug: "men", name: { ar: "رجالي", en: "Men", he: "גברים" } as L3 },
  { slug: "women", name: { ar: "نسائي", en: "Women", he: "נשים" } as L3 },
  { slug: "kids", name: { ar: "أطفال", en: "Kids", he: "ילדים" } as L3 },
  { slug: "shoes", name: { ar: "أحذية", en: "Shoes", he: "נעליים" } as L3 },
  { slug: "accessories", name: { ar: "إكسسوارات", en: "Accessories", he: "אביזרים" } as L3 },
];

// ───────── Coupons / campaigns ─────────
export const coupons = [
  { code: "WELCOME10", description: "10% off first order", discountType: "PERCENTAGE" as const, discountValue: 10, minOrderAmount: 100, firstOrderOnly: true },
  { code: "FREESHIP", description: "Free shipping over 250", discountType: "FREE_SHIPPING" as const, discountValue: 0, minOrderAmount: 250, firstOrderOnly: false },
];
export const campaigns = [
  { slug: "buy-3-save-10", name: { ar: "اشترِ 3 ووفّر 10%", en: "Buy 3 save 10%", he: "קנו 3 וחסכו 10%" } as L3, kind: "BULK_QUANTITY" as const, discountType: "PERCENTAGE" as const, discountValue: 10, minItemCount: 3 },
  { slug: "spend-500-save-50", name: { ar: "وفّر 50₪ عند 500₪", en: "Spend 500 save 50", he: "הוציאו 500 וחסכו 50" } as L3, kind: "BULK_VALUE" as const, discountType: "FIXED_AMOUNT" as const, discountValue: 50, minOrderAmount: 500 },
];

// ───────── Demo catalog (images are generated from `shape` + `colors` by scripts/generate-demo-images.ts) ─────────
export type ShapeKey = "tshirt" | "shirt" | "hoodie" | "jacket" | "trousers" | "dress" | "skirt" | "sneaker" | "boot" | "cap" | "bag";
export type DemoProduct = {
  slug: string; category: string; shape: ShapeKey; gender: "men" | "women" | "kids" | "unisex";
  price: number; comparePrice?: number; featured?: boolean; outfitSlot?: string;
  name: L3; description: L3;
  colors: { name: string; hex: string }[]; sizes: string[]; stockPerVariant: number;
};

const SZ = ["S", "M", "L", "XL"], SZK = ["4Y", "6Y", "8Y", "10Y"], SZS = ["39", "41", "43", "45"], SZSW = ["36", "38", "40", "42"];
const BLK = { name: "Black", hex: "#111111" }, WHT = { name: "White", hex: "#F5F5F5" }, GRY = { name: "Gray", hex: "#8A8A8A" };
const SND = { name: "Sand", hex: "#CDBFA7" }, NVY = { name: "Navy", hex: "#22304A" }, OLV = { name: "Olive", hex: "#59603F" };

export const demoProducts: DemoProduct[] = [
  { slug: "demo-classic-tee", category: "men", shape: "tshirt", gender: "men", price: 89, comparePrice: 119, featured: true, outfitSlot: "top",
    name: { ar: "تيشيرت كلاسيك قطني", en: "Classic Cotton Tee", he: "חולצת כותנה קלאסית" },
    description: { ar: "تيشيرت قطن ناعم بقصّة مريحة للاستعمال اليومي.", en: "Soft cotton tee with a relaxed everyday fit.", he: "חולצת כותנה רכה בגזרה נוחה ליום-יום." },
    colors: [WHT, BLK, GRY], sizes: SZ, stockPerVariant: 12 },
  { slug: "demo-oxford-shirt", category: "men", shape: "shirt", gender: "men", price: 159, outfitSlot: "top",
    name: { ar: "قميص أكسفورد", en: "Oxford Shirt", he: "חולצת אוקספורד" },
    description: { ar: "قميص رسمي خفيف بياقة كلاسيكية.", en: "Light formal shirt with a classic collar.", he: "חולצה אלגנטית קלה עם צווארון קלאסי." },
    colors: [WHT, NVY], sizes: SZ, stockPerVariant: 8 },
  { slug: "demo-hoodie", category: "men", shape: "hoodie", gender: "men", price: 189, comparePrice: 229, featured: true, outfitSlot: "top",
    name: { ar: "هودي بسحّاب", en: "Zip Hoodie", he: "קפוצ'ון עם רוכסן" },
    description: { ar: "هودي دافئ من القطن المبطّن.", en: "Warm hoodie in brushed cotton.", he: "קפוצ'ון חם מכותנה ממוברשת." },
    colors: [BLK, GRY, OLV], sizes: SZ, stockPerVariant: 10 },
  { slug: "demo-chino-trousers", category: "men", shape: "trousers", gender: "men", price: 179, outfitSlot: "bottom",
    name: { ar: "بنطلون تشينو", en: "Chino Trousers", he: "מכנסי צ'ינו" },
    description: { ar: "بنطلون عملي بقصّة مستقيمة.", en: "Practical straight-cut trousers.", he: "מכנסיים פרקטיים בגזרה ישרה." },
    colors: [SND, NVY, BLK], sizes: SZ, stockPerVariant: 9 },
  { slug: "demo-bomber-jacket", category: "men", shape: "jacket", gender: "men", price: 289, comparePrice: 349, outfitSlot: "outer",
    name: { ar: "جاكيت بومبر", en: "Bomber Jacket", he: "מעיל בומבר" },
    description: { ar: "جاكيت خفيف للمواسم الانتقالية.", en: "Lightweight jacket for in-between seasons.", he: "מעיל קל לעונות המעבר." },
    colors: [BLK, OLV], sizes: SZ, stockPerVariant: 6 },
  { slug: "demo-summer-dress", category: "women", shape: "dress", gender: "women", price: 219, comparePrice: 259, featured: true, outfitSlot: "dress",
    name: { ar: "فستان صيفي", en: "Summer Dress", he: "שמלת קיץ" },
    description: { ar: "فستان منسدل بقماش خفيف.", en: "Flowing dress in a breathable fabric.", he: "שמלה זורמת מבד נושם." },
    colors: [WHT, SND, BLK], sizes: SZ, stockPerVariant: 8 },
  { slug: "demo-pleated-skirt", category: "women", shape: "skirt", gender: "women", price: 139, outfitSlot: "bottom",
    name: { ar: "تنّورة مطوية", en: "Pleated Skirt", he: "חצאית פליסה" },
    description: { ar: "تنّورة ميدي بطيّات ناعمة.", en: "Midi skirt with soft pleats.", he: "חצאית מידי עם קפלים רכים." },
    colors: [BLK, GRY, SND], sizes: SZ, stockPerVariant: 8 },
  { slug: "demo-linen-blouse", category: "women", shape: "shirt", gender: "women", price: 149, outfitSlot: "top",
    name: { ar: "بلوزة كتّان", en: "Linen Blouse", he: "חולצת פשתן" },
    description: { ar: "بلوزة كتّان مريحة للصيف.", en: "Comfortable linen blouse for summer.", he: "חולצת פשתן נוחה לקיץ." },
    colors: [WHT, SND], sizes: SZ, stockPerVariant: 8 },
  { slug: "demo-wide-trousers", category: "women", shape: "trousers", gender: "women", price: 199, outfitSlot: "bottom",
    name: { ar: "بنطلون واسع", en: "Wide-Leg Trousers", he: "מכנסיים רחבים" },
    description: { ar: "بنطلون واسع بخصر مرتفع.", en: "High-waist wide-leg trousers.", he: "מכנסיים רחבים בגזרה גבוהה." },
    colors: [BLK, NVY], sizes: SZ, stockPerVariant: 7 },
  { slug: "demo-kids-tee", category: "kids", shape: "tshirt", gender: "kids", price: 55, featured: true,
    name: { ar: "تيشيرت أطفال", en: "Kids Tee", he: "חולצת ילדים" },
    description: { ar: "تيشيرت قطن للأطفال بألوان هادئة.", en: "Cotton kids tee in calm colors.", he: "חולצת כותנה לילדים בצבעים רגועים." },
    colors: [WHT, GRY, NVY], sizes: SZK, stockPerVariant: 14 },
  { slug: "demo-kids-hoodie", category: "kids", shape: "hoodie", gender: "kids", price: 119,
    name: { ar: "هودي أطفال", en: "Kids Hoodie", he: "קפוצ'ון ילדים" },
    description: { ar: "هودي ناعم ودافئ للأطفال.", en: "Soft, warm hoodie for kids.", he: "קפוצ'ון רך וחם לילדים." },
    colors: [GRY, BLK], sizes: SZK, stockPerVariant: 10 },
  { slug: "demo-kids-joggers", category: "kids", shape: "trousers", gender: "kids", price: 79,
    name: { ar: "بنطلون رياضي أطفال", en: "Kids Joggers", he: "מכנסי ג'וגר ילדים" },
    description: { ar: "بنطلون رياضي بمطّاط مريح.", en: "Joggers with a comfy elastic waist.", he: "מכנסי ג'וגר עם גומי נוח." },
    colors: [BLK, GRY], sizes: SZK, stockPerVariant: 10 },
  { slug: "demo-sneakers", category: "shoes", shape: "sneaker", gender: "unisex", price: 259, comparePrice: 299, featured: true, outfitSlot: "shoes",
    name: { ar: "حذاء رياضي أبيض", en: "White Sneakers", he: "סניקרס לבנים" },
    description: { ar: "حذاء رياضي بسيط بنعل مريح.", en: "Minimal sneakers with a cushioned sole.", he: "סניקרס מינימליסטיים עם סוליה נוחה." },
    colors: [WHT, BLK], sizes: SZS, stockPerVariant: 6 },
  { slug: "demo-leather-boots", category: "shoes", shape: "boot", gender: "men", price: 349, outfitSlot: "shoes",
    name: { ar: "جزمة جلد", en: "Leather Boots", he: "מגפי עור" },
    description: { ar: "جزمة جلد بنعل متين.", en: "Leather boots with a durable sole.", he: "מגפי עור עם סוליה עמידה." },
    colors: [BLK, { name: "Brown", hex: "#4A3426" }], sizes: SZS, stockPerVariant: 5 },
  { slug: "demo-women-sneakers", category: "shoes", shape: "sneaker", gender: "women", price: 239, outfitSlot: "shoes",
    name: { ar: "حذاء رياضي نسائي", en: "Women's Sneakers", he: "סניקרס לנשים" },
    description: { ar: "حذاء خفيف للاستعمال اليومي.", en: "Light everyday sneakers.", he: "סניקרס קלים ליום-יום." },
    colors: [WHT, GRY], sizes: SZSW, stockPerVariant: 6 },
  { slug: "demo-cap", category: "accessories", shape: "cap", gender: "unisex", price: 59,
    name: { ar: "قبّعة قطنية", en: "Cotton Cap", he: "כובע כותנה" },
    description: { ar: "قبّعة بإبزيم قابل للتعديل.", en: "Cap with an adjustable strap.", he: "כובע עם רצועה מתכווננת." },
    colors: [BLK, SND], sizes: ["One size"], stockPerVariant: 20 },
  { slug: "demo-tote-bag", category: "accessories", shape: "bag", gender: "unisex", price: 99,
    name: { ar: "شنطة قماش", en: "Canvas Tote", he: "תיק בד" },
    description: { ar: "شنطة قماش واسعة بمقبضين.", en: "Roomy canvas tote with two handles.", he: "תיק בד מרווח עם שתי ידיות." },
    colors: [SND, BLK], sizes: ["One size"], stockPerVariant: 15 },
];

// ───────── Demo customers / orders / returns / media / social (all optional, seeded only with ALLOW_DEMO_SEED) ─────────
export const demoCustomers = [
  { email: "customer1@example.test", name: "Lina Demo", phone: "+970599111111", zone: "west-bank", city: "Ramallah", street: "Main St 12" },
  { email: "customer2@example.test", name: "Omar Demo", phone: "+970599222222", zone: "jerusalem", city: "Jerusalem", street: "Salah Eddin 5" },
  { email: "customer3@example.test", name: "Noa Demo", phone: "+972501333333", zone: "israel", city: "Haifa", street: "Herzl 20" },
];
/** Each demo order = customer index, zone, [productSlug, qty][], final status. */
export const demoOrders: { customer: number; items: [string, number][]; status: "PENDING" | "CONFIRMED" | "PREPARING" | "OUT_FOR_DELIVERY" | "DELIVERED" | "CANCELLED" | "RETURNED"; courier?: number; cashCollected?: boolean }[] = [
  { customer: 0, items: [["demo-classic-tee", 2], ["demo-chino-trousers", 1]], status: "DELIVERED", courier: 0, cashCollected: true },
  { customer: 1, items: [["demo-summer-dress", 1]], status: "OUT_FOR_DELIVERY", courier: 1 },
  { customer: 2, items: [["demo-sneakers", 1], ["demo-cap", 1]], status: "PREPARING" },
  { customer: 0, items: [["demo-kids-tee", 3]], status: "PENDING" },
  { customer: 1, items: [["demo-bomber-jacket", 1]], status: "CANCELLED" },
  { customer: 2, items: [["demo-hoodie", 1]], status: "RETURNED", courier: 2, cashCollected: true },
];
export const demoReturn = { orderIndex: 5, reason: "Wrong size / ما بناسب المقاس", status: "PENDING" };

export const mediaStyles = [
  { style: "white-studio", kind: "IMAGE", prompt: "Product cutout of [PRODUCT] on seamless white studio background, softbox lighting, subtle floor shadow, e-commerce catalog photo, 4:5" },
  { style: "old-city-arches", kind: "IMAGE", prompt: "Model wearing [PRODUCT] walking past warm limestone arches in an old city alley, golden hour, editorial fashion photo, 35mm" },
  { style: "flat-lay", kind: "IMAGE", prompt: "Flat lay of [PRODUCT] neatly folded on light linen, top-down view, soft daylight, minimal styling, 1:1" },
  { style: "hero-loop", kind: "VIDEO", prompt: "Slow cinematic dolly around a clothing rack, soft studio light, monochrome set, seamless loop, 8 seconds, 16:9" },
];
export const demoSocialPosts = [
  { platform: "instagram", caption: { ar: "وصل جديد 🤍 تشكيلة الموسم بأسعار حلوة. الدفع عند الاستلام.", en: "New arrivals are here. Cash on delivery.", he: "הגיעו חדשים. תשלום במזומן בעת המסירה." } as L3 },
  { platform: "facebook", caption: { ar: "توصيل للضفة والقدس والداخل.", en: "Delivery to the West Bank, Jerusalem and inside Israel.", he: "משלוחים לגדה, לירושלים ולישראל." } as L3 },
];

/** Helper used by pages: localized brand name. */
export const brandName = (locale: string) => (brand.name as Record<string, string>)[locale] ?? brand.name.en;
