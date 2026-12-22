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
export const HOMEPAGE_CAMPAIGN_SETTING_KEY = "homepage_campaign";

/** Default homepage campaign. Runtime copy comes from StoreSetting when present. */
export const homepageCampaign = {
  title: { ar: "موسم جديد", en: "New Season", he: "עונה חדשה" } as L3,
  subtitle: {
    ar: "اكتشفوا مجموعة أبوليلى الجديدة",
    en: "Discover the new AboLila collection",
    he: "גלו את קולקציית אבוליילי החדשה",
  } as L3,
  ctaLabel: { ar: "تسوق الآن", en: "Shop Now", he: "קנו עכשיו" } as L3,
  href: "/products",
  heroImages: ["/images/products/real/dress-1.jpg"],
  categoryImages: {
    women: "/images/products/real/dress-1.jpg",
    men: "/images/products/real/jacket-2.jpg",
    kids: "/images/products/real/hoodie-3.jpg",
    shoes: "/images/products/real/sneaker-2.jpg",
  },
};

export const hero = {
  scenes: homepageCampaign.heroImages.map((src) => ({ src })),
  marqueeKeys: ["women", "men", "kids", "shoes"],
};
export const homeCategories = ["women", "men", "kids", "shoes"].map((key) => ({
  key,
  image: homepageCampaign.categoryImages[key as keyof typeof homepageCampaign.categoryImages],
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

// ───────── Coupons / campaigns / sales (home showcase + checkout) ─────────
export const coupons = [
  {
    code: "WELCOME10",
    description: "10% off first order",
    descriptionL3: { ar: "خصم 10% على أول طلب", en: "10% off your first order", he: "10% הנחה על ההזמנה הראשונה" } as L3,
    discountType: "PERCENTAGE" as const,
    discountValue: 10,
    minOrderAmount: 100,
    firstOrderOnly: true,
  },
  {
    code: "FREESHIP",
    description: "Free shipping over 350",
    descriptionL3: { ar: "شحن مجاني فوق 350₪", en: "Free shipping over ₪350", he: "משלוח חינם מעל ₪350" } as L3,
    discountType: "FREE_SHIPPING" as const,
    discountValue: 0,
    minOrderAmount: 350,
    firstOrderOnly: false,
  },
  {
    code: "ABOLILA15",
    description: "15% off orders over 300",
    descriptionL3: { ar: "خصم 15% فوق 300₪", en: "15% off orders over ₪300", he: "15% הנחה מעל ₪300" } as L3,
    discountType: "PERCENTAGE" as const,
    discountValue: 15,
    minOrderAmount: 300,
    firstOrderOnly: false,
  },
  {
    code: "SAVE40",
    description: "₪40 off orders over 400",
    descriptionL3: { ar: "وفّر 40₪ فوق 400₪", en: "₪40 off orders over ₪400", he: "חסכו ₪40 מעל ₪400" } as L3,
    discountType: "FIXED_AMOUNT" as const,
    discountValue: 40,
    minOrderAmount: 400,
    firstOrderOnly: false,
  },
];

export const campaigns = [
  {
    slug: "buy-3-save-10",
    name: { ar: "اشترِ 3 ووفّر 10%", en: "Buy 3, save 10%", he: "קנו 3 וחסכו 10%" } as L3,
    blurb: {
      ar: "أضف ثلاثة قطع للسلة واحصل على خصم تلقائي.",
      en: "Add three pieces to your bag for an automatic discount.",
      he: "הוסיפו שלושה פריטים לסל וקבלו הנחה אוטומטית.",
    } as L3,
    kind: "BULK_QUANTITY" as const,
    discountType: "PERCENTAGE" as const,
    discountValue: 10,
    minItemCount: 3,
    priority: 3,
  },
  {
    slug: "spend-500-save-50",
    name: { ar: "وفّر 50₪ عند 500₪", en: "Spend ₪500, save ₪50", he: "הוציאו ₪500 וחסכו ₪50" } as L3,
    blurb: {
      ar: "حملة قيمة على الطلبات الكبيرة — الدفع عند الاستلام.",
      en: "A value campaign on larger orders — cash on delivery.",
      he: "קמפיין ערך להזמנות גדולות — תשלום במזומן במסירה.",
    } as L3,
    kind: "BULK_VALUE" as const,
    discountType: "FIXED_AMOUNT" as const,
    discountValue: 50,
    minOrderAmount: 500,
    priority: 2,
  },
  {
    slug: "cart-boost",
    name: { ar: "دفعة السلة 8%", en: "Cart boost 8%", he: "בונוס עגלה 8%" } as L3,
    blurb: {
      ar: "خصم 8% عندما تصل السلة إلى 150₪.",
      en: "8% off when your bag reaches ₪150.",
      he: "8% הנחה כשהסל מגיע ל־₪150.",
    } as L3,
    kind: "GENERAL" as const,
    discountType: "PERCENTAGE" as const,
    discountValue: 8,
    minOrderAmount: 150,
    priority: 1,
  },
  {
    slug: "weekend-pair",
    name: { ar: "قطعة ثانية بنصف السعر", en: "Second piece half price", he: "פריט שני בחצי מחיר" } as L3,
    blurb: {
      ar: "اشترِ قطعتين من نفس الفئة ووفّر نصف سعر الثانية.",
      en: "Buy two from the same edit and save half on the second.",
      he: "קנו שניים מאותה עריכה וחסכו חצי על השני.",
    } as L3,
    kind: "BULK_QUANTITY" as const,
    discountType: "PERCENTAGE" as const,
    discountValue: 25,
    minItemCount: 2,
    priority: 4,
  },
];

export const saleEvents = [
  {
    slug: "season-edit",
    name: { ar: "تخفيضات الموسم", en: "Season edit sale", he: "מבצע עונה" } as L3,
    desc: {
      ar: "خصم موسمي على مختارات رجالي ونسائي — لفترة محدودة.",
      en: "Seasonal markdown on selected men and women pieces — limited time.",
      he: "הנחה עונתית על פריטי גברים ונשים נבחרים — לזמן מוגבל.",
    } as L3,
    discountPct: 20,
    days: 21,
  },
  {
    slug: "shoes-flash",
    name: { ar: "عرض الأحذية السريع", en: "Shoes flash offer", he: "מבצע נעליים מהיר" } as L3,
    desc: {
      ar: "خصم إضافي على الأحذية المختارة هذا الأسبوع.",
      en: "Extra off on selected shoes this week.",
      he: "הנחה נוספת על נעליים נבחרות השבוע.",
    } as L3,
    discountPct: 15,
    days: 7,
  },
];

export const autoDiscounts = [
  {
    name: "Cart over ₪200",
    description: "5% auto discount on qualifying carts",
    discountType: "PERCENTAGE" as const,
    discountValue: 5,
    condition: "min_subtotal",
    conditionValue: 200,
    priority: 1,
  },
  {
    name: "Free shipping threshold",
    description: "Free shipping when cart meets store threshold",
    discountType: "FREE_SHIPPING" as const,
    discountValue: 0,
    condition: "min_subtotal",
    conditionValue: brand.freeShippingThreshold,
    priority: 2,
  },
];

// ───────── Demo catalog (generated; images from `pnpm images:demo`) ─────────
export type ShapeKey =
  | "tshirt" | "shirt" | "hoodie" | "jacket" | "trousers" | "jeans" | "shorts"
  | "dress" | "skirt" | "abaya" | "sneaker" | "boot" | "sandal" | "loafer" | "cap" | "bag";
export type StyleKey = "casual" | "formal" | "sport" | "streetwear" | "modest" | "evening";
export type MaterialKey = "cotton" | "linen" | "denim" | "wool" | "leather" | "synthetic";
export type FitKey = "slim" | "regular" | "relaxed";
export type SeasonKey = "summer" | "winter" | "all";
export type PatternKey = "plain" | "stripes" | "dots" | "texture";

const STYLE_LABEL: Record<StyleKey, L3> = {
  casual: { en: "casual", ar: "كاجوال", he: "קז'ואל" },
  formal: { en: "formal", ar: "رسمي", he: "רשמי" },
  sport: { en: "sport", ar: "رياضي", he: "ספורט" },
  streetwear: { en: "streetwear", ar: "ستريت وير", he: "סטריטוור" },
  modest: { en: "modest", ar: "محتشم", he: "צנוע" },
  evening: { en: "evening", ar: "سهرة", he: "ערב" },
};
const MATERIAL_LABEL: Record<MaterialKey, L3> = {
  cotton: { en: "cotton", ar: "قطن", he: "כותנה" },
  linen: { en: "linen", ar: "كتان", he: "פשתן" },
  denim: { en: "denim", ar: "دنيم", he: "דנים" },
  wool: { en: "wool", ar: "صوف", he: "צמר" },
  leather: { en: "leather", ar: "جلد", he: "עור" },
  synthetic: { en: "synthetic", ar: "قماش صناعي", he: "סינתטי" },
};
const FIT_LABEL: Record<FitKey, L3> = {
  slim: { en: "slim", ar: "ضيقة", he: "צמודה" },
  regular: { en: "regular", ar: "عادية", he: "רגילה" },
  relaxed: { en: "relaxed", ar: "مريحة", he: "רפויה" },
};
const SEASON_LABEL: Record<SeasonKey, L3> = {
  summer: { en: "summer", ar: "الصيف", he: "הקיץ" },
  winter: { en: "winter", ar: "الشتاء", he: "החורף" },
  all: { en: "all-season", ar: "كل المواسم", he: "כל העונות" },
};

export type DemoProduct = {
  slug: string; category: string; shape: ShapeKey; gender: "men" | "women" | "kids" | "unisex";
  price: number; comparePrice?: number; featured?: boolean; outfitSlot?: string;
  name: L3; description: L3;
  colors: { name: string; hex: string }[]; sizes: string[]; stockPerVariant: number;
  style: StyleKey; material: MaterialKey; fit: FitKey; season: SeasonKey; pattern: PatternKey;
  styleTags: string[]; occasionTags: string[];
};

/** Change this one number to grow/shrink the demo catalog. */
export const DEMO_CATALOG_TARGET = 100;

/**
 * Demo catalog images: local Unsplash JPGs under /images/products/real
 * (run `pnpm images:photos`). SVG placeholders remain under /images/products/*.svg.
 */
export const imageSource: "local" | "url" = "local";

/** Map catalog shape → outfit engine slot (must match OUTFIT_SLOTS in src/lib/outfit.ts). */
export function outfitSlotFor(
  shape: ShapeKey,
  gender: DemoProduct["gender"],
): string | undefined {
  switch (shape) {
    case "jacket":
      return "jacket";
    case "boot":
      return "boots";
    case "sneaker":
    case "sandal":
    case "loafer":
      return "shoes";
    case "trousers":
    case "jeans":
    case "shorts":
    case "skirt":
      return "trousers";
    case "dress":
    case "abaya":
      return "blouse";
    case "shirt":
    case "tshirt":
    case "hoodie":
      return gender === "women" ? "blouse" : "shirt";
    default:
      return undefined;
  }
}

/** Outfit UI style vocabulary (classic/modern/…). */
function outfitStyleTags(style: StyleKey): string[] {
  switch (style) {
    case "formal":
      return ["elegant", "classic"];
    case "evening":
      return ["elegant", "minimal"];
    case "streetwear":
      return ["street", "modern"];
    case "sport":
      return ["modern", "minimal"];
    case "modest":
      return ["classic", "elegant"];
    case "casual":
    default:
      return ["classic", "modern"];
  }
}

/** Outfit UI occasion vocabulary (casual/work/formal/evening/outdoor). */
function outfitOccasionTags(style: StyleKey, season: SeasonKey): string[] {
  const tags = new Set<string>();
  if (style === "formal") {
    tags.add("work");
    tags.add("formal");
  } else if (style === "evening") {
    tags.add("evening");
  } else if (style === "sport") {
    tags.add("outdoor");
    tags.add("casual");
  } else if (style === "streetwear") {
    tags.add("casual");
    tags.add("outdoor");
  } else if (style === "modest") {
    tags.add("formal");
    tags.add("casual");
  } else {
    tags.add("casual");
  }
  if (season === "winter") tags.add("outdoor");
  if (season === "summer") tags.add("casual");
  return [...tags];
}

export const filterFacets = {
  styles: ["casual", "formal", "sport", "streetwear", "modest", "evening"] as StyleKey[],
  materials: ["cotton", "linen", "denim", "wool", "leather", "synthetic"] as MaterialKey[],
  fits: ["slim", "regular", "relaxed"] as FitKey[],
  seasons: ["summer", "winter", "all"] as SeasonKey[],
};

const SZ = ["S", "M", "L", "XL"], SZK = ["4Y", "6Y", "8Y", "10Y"];
const SZS = ["39", "40", "41", "42", "43", "44", "45"], SZSW = ["36", "37", "38", "39", "40", "41", "42"];
const BLK = { name: "Black", hex: "#111111" }, WHT = { name: "White", hex: "#F5F5F5" }, GRY = { name: "Gray", hex: "#8A8A8A" };
const SND = { name: "Sand", hex: "#CDBFA7" }, NVY = { name: "Navy", hex: "#22304A" }, OLV = { name: "Olive", hex: "#59603F" };
const CHR = { name: "Charcoal", hex: "#3A3A3A" }, IVY = { name: "Ivory", hex: "#F2EDE4" };
const COLOR_POOL = [BLK, WHT, GRY, SND, NVY, OLV, CHR, IVY];

type BaseRow = {
  category: string; gender: DemoProduct["gender"]; shape: ShapeKey; slot?: string;
  styles: StyleKey[]; materials: MaterialKey[]; fits: FitKey[]; seasons: SeasonKey[];
  labels: L3[]; // name stems (en/ar/he)
  basePrice: number; sizes: string[];
};

/** Small tables — products are the cartesian expansion of these rows × variants. */
const CATALOG_BASES: BaseRow[] = [
  // slot left undefined — expandBase uses outfitSlotFor(shape, gender)
  { category: "men", gender: "men", shape: "tshirt", styles: ["casual", "streetwear", "sport"], materials: ["cotton", "synthetic"], fits: ["regular", "relaxed", "slim"], seasons: ["summer", "all"],
    labels: [{ en: "Studio Tee", ar: "تيشيرت ستوديو", he: "חולצת סטודיו" }, { en: "Essential Tee", ar: "تيشيرت أساسي", he: "חולצת יסוד" }, { en: "Pima Tee", ar: "تيشيرت بيما", he: "חולצת פימה" }], basePrice: 79, sizes: SZ },
  { category: "men", gender: "men", shape: "shirt", styles: ["formal", "casual"], materials: ["cotton", "linen"], fits: ["slim", "regular"], seasons: ["all", "summer"],
    labels: [{ en: "Oxford Shirt", ar: "قميص أكسفورد", he: "חולצת אוקספורד" }, { en: "Linen Shirt", ar: "قميص كتّان", he: "חולצת פשתן" }], basePrice: 149, sizes: SZ },
  { category: "men", gender: "men", shape: "hoodie", styles: ["streetwear", "sport", "casual"], materials: ["cotton", "synthetic"], fits: ["relaxed", "regular"], seasons: ["winter", "all"],
    labels: [{ en: "Zip Hoodie", ar: "هودي بسحّاب", he: "קפוצ'ון רוכסן" }, { en: "Heavy Hoodie", ar: "هودي ثقيل", he: "קפוצ'ון כבד" }], basePrice: 179, sizes: SZ },
  { category: "men", gender: "men", shape: "jacket", styles: ["casual", "streetwear"], materials: ["synthetic", "wool"], fits: ["regular"], seasons: ["winter", "all"],
    labels: [{ en: "Bomber Jacket", ar: "جاكيت بومبر", he: "מעיל בומבר" }, { en: "Field Jacket", ar: "جاكيت ميداني", he: "מעיל שדה" }], basePrice: 279, sizes: SZ },
  { category: "men", gender: "men", shape: "trousers", styles: ["formal", "casual"], materials: ["cotton", "wool"], fits: ["slim", "regular", "relaxed"], seasons: ["all"],
    labels: [{ en: "Chino Trousers", ar: "بنطلون تشينو", he: "מכנסי צ'ינו" }, { en: "Tapered Trousers", ar: "بنطلون مضيّق", he: "מכנסיים מחודדים" }], basePrice: 169, sizes: SZ },
  { category: "men", gender: "men", shape: "jeans", styles: ["casual", "streetwear"], materials: ["denim"], fits: ["slim", "regular", "relaxed"], seasons: ["all"],
    labels: [{ en: "Straight Jeans", ar: "جينز مستقيم", he: "ג'ינס ישר" }, { en: "Relaxed Jeans", ar: "جينز مريح", he: "ג'ינס רפוי" }], basePrice: 199, sizes: SZ },
  { category: "men", gender: "men", shape: "shorts", styles: ["casual", "sport"], materials: ["cotton", "linen"], fits: ["regular", "relaxed"], seasons: ["summer"],
    labels: [{ en: "Chino Shorts", ar: "شورت تشينو", he: "שורט צ'ינו" }, { en: "Sport Shorts", ar: "شورت رياضي", he: "שורט ספורט" }], basePrice: 99, sizes: SZ },
  { category: "women", gender: "women", shape: "dress", styles: ["casual", "evening", "formal"], materials: ["cotton", "linen", "synthetic"], fits: ["regular", "relaxed"], seasons: ["summer", "all"],
    labels: [{ en: "Summer Dress", ar: "فستان صيفي", he: "שמלת קיץ" }, { en: "Midi Dress", ar: "فستان ميدي", he: "שמלת מידי" }, { en: "Column Dress", ar: "فستان عمودي", he: "שמלה ישרה" }], basePrice: 209, sizes: SZ },
  { category: "women", gender: "women", shape: "abaya", styles: ["modest", "formal", "evening"], materials: ["synthetic", "wool", "cotton"], fits: ["relaxed", "regular"], seasons: ["all"],
    labels: [{ en: "Classic Abaya", ar: "عباية كلاسيك", he: "עבאיה קלאסית" }, { en: "Evening Abaya", ar: "عباية سهرة", he: "עבאיה ערב" }], basePrice: 289, sizes: SZ },
  { category: "women", gender: "women", shape: "skirt", styles: ["formal", "casual", "modest"], materials: ["cotton", "wool", "synthetic"], fits: ["regular", "slim"], seasons: ["all", "summer"],
    labels: [{ en: "Pleated Skirt", ar: "تنّورة مطوية", he: "חצאית פליסה" }, { en: "A-Line Skirt", ar: "تنّورة A", he: "חצאית A" }], basePrice: 129, sizes: SZ },
  { category: "women", gender: "women", shape: "shirt", styles: ["formal", "casual"], materials: ["linen", "cotton"], fits: ["regular", "relaxed"], seasons: ["summer", "all"],
    labels: [{ en: "Linen Blouse", ar: "بلوزة كتّان", he: "חולצת פשתן" }, { en: "Crisp Shirt", ar: "قميص نسائي", he: "חולצה חדה" }], basePrice: 139, sizes: SZ },
  { category: "women", gender: "women", shape: "trousers", styles: ["formal", "casual"], materials: ["cotton", "synthetic", "wool"], fits: ["slim", "relaxed", "regular"], seasons: ["all"],
    labels: [{ en: "Wide-Leg Trousers", ar: "بنطلون واسع", he: "מכנסיים רחבים" }, { en: "Straight Trousers", ar: "بنطلون مستقيم", he: "מכנסיים ישרים" }], basePrice: 189, sizes: SZ },
  { category: "women", gender: "women", shape: "jeans", styles: ["casual", "streetwear"], materials: ["denim"], fits: ["slim", "regular", "relaxed"], seasons: ["all"],
    labels: [{ en: "High-Rise Jeans", ar: "جينز مرتفع", he: "ג'ינס גבוה" }, { en: "Mom Jeans", ar: "جينز موم", he: "ג'ינס מאם" }], basePrice: 189, sizes: SZ },
  { category: "women", gender: "women", shape: "hoodie", styles: ["casual", "streetwear"], materials: ["cotton"], fits: ["relaxed"], seasons: ["winter", "all"],
    labels: [{ en: "Soft Hoodie", ar: "هودي ناعم", he: "קפוצ'ון רך" }], basePrice: 169, sizes: SZ },
  { category: "women", gender: "women", shape: "tshirt", styles: ["casual", "sport"], materials: ["cotton"], fits: ["regular", "relaxed"], seasons: ["summer", "all"],
    labels: [{ en: "Everyday Tee", ar: "تيشيرت يومي", he: "חולצה יומית" }, { en: "Rib Tee", ar: "تيشيرت مضلّع", he: "חולצת ריב" }], basePrice: 75, sizes: SZ },
  { category: "kids", gender: "kids", shape: "tshirt", styles: ["casual", "sport"], materials: ["cotton"], fits: ["regular"], seasons: ["summer", "all"],
    labels: [{ en: "Kids Tee", ar: "تيشيرت أطفال", he: "חולצת ילדים" }, { en: "School Tee", ar: "تيشيرت مدرسي", he: "חולצת בית ספר" }, { en: "Soft Tee", ar: "تيشيرت ناعم", he: "חולצה רכה" }], basePrice: 49, sizes: SZK },
  { category: "kids", gender: "kids", shape: "hoodie", styles: ["casual", "sport"], materials: ["cotton", "synthetic"], fits: ["regular", "relaxed"], seasons: ["winter", "all"],
    labels: [{ en: "Kids Hoodie", ar: "هودي أطفال", he: "קפוצ'ון ילדים" }, { en: "Active Hoodie", ar: "هودي نشاط", he: "קפוצ'ון פעילות" }], basePrice: 99, sizes: SZK },
  { category: "kids", gender: "kids", shape: "trousers", styles: ["casual", "sport"], materials: ["cotton"], fits: ["regular", "relaxed"], seasons: ["all"],
    labels: [{ en: "Kids Joggers", ar: "بنطلون رياضي", he: "מכנסי ג'וגר" }, { en: "Kids Soft Pants", ar: "بنطلون ناعم", he: "מכנסיים רכים" }], basePrice: 69, sizes: SZK },
  { category: "kids", gender: "kids", shape: "jacket", styles: ["casual", "sport"], materials: ["synthetic", "cotton"], fits: ["regular"], seasons: ["winter", "all"],
    labels: [{ en: "Kids Jacket", ar: "جاكيت أطفال", he: "מעיל ילדים" }, { en: "Rain Jacket", ar: "جاكيت مطر", he: "מעיל גשם" }], basePrice: 119, sizes: SZK },
  { category: "kids", gender: "kids", shape: "shorts", styles: ["casual", "sport"], materials: ["cotton"], fits: ["regular"], seasons: ["summer"],
    labels: [{ en: "Kids Shorts", ar: "شورت أطفال", he: "שורט ילדים" }], basePrice: 55, sizes: SZK },
  { category: "shoes", gender: "men", shape: "sneaker", styles: ["sport", "casual", "streetwear"], materials: ["leather", "synthetic"], fits: ["regular"], seasons: ["all"],
    labels: [{ en: "Court Sneakers", ar: "حذاء كورت", he: "סניקרס קורט" }, { en: "Runner", ar: "حذاء جري", he: "ראנר" }], basePrice: 229, sizes: SZS },
  { category: "shoes", gender: "women", shape: "sneaker", styles: ["sport", "casual"], materials: ["synthetic", "leather"], fits: ["regular"], seasons: ["all"],
    labels: [{ en: "Women's Sneakers", ar: "حذاء نسائي", he: "סניקרס לנשים" }, { en: "Knit Trainer", ar: "حذاء محاك", he: "טריינר סרוג" }], basePrice: 219, sizes: SZSW },
  { category: "shoes", gender: "kids", shape: "sneaker", styles: ["sport", "casual"], materials: ["synthetic"], fits: ["regular"], seasons: ["all"],
    labels: [{ en: "Kids Sneakers", ar: "حذاء أطفال", he: "סניקרס ילדים" }], basePrice: 149, sizes: ["28", "30", "32", "34", "36"] },
  { category: "shoes", gender: "men", shape: "boot", styles: ["formal", "casual"], materials: ["leather"], fits: ["regular"], seasons: ["winter", "all"],
    labels: [{ en: "Leather Boots", ar: "جزمة جلد", he: "מגפי עור" }, { en: "Chelsea Boots", ar: "جزمة تشيلسي", he: "מגפי צ'לסי" }], basePrice: 329, sizes: SZS },
  { category: "shoes", gender: "women", shape: "boot", styles: ["casual", "evening"], materials: ["leather"], fits: ["regular"], seasons: ["winter", "all"],
    labels: [{ en: "Ankle Boots", ar: "جزمة كاحل", he: "מגפון" }], basePrice: 299, sizes: SZSW },
  { category: "shoes", gender: "women", shape: "sandal", styles: ["casual", "evening"], materials: ["leather", "synthetic"], fits: ["regular"], seasons: ["summer"],
    labels: [{ en: "Flat Sandals", ar: "صندل مسطّح", he: "סנדלים שטוחים" }, { en: "Strap Sandals", ar: "صندل بشرائط", he: "סנדלי רצועות" }], basePrice: 159, sizes: SZSW },
  { category: "shoes", gender: "men", shape: "loafer", styles: ["formal", "casual"], materials: ["leather"], fits: ["regular", "slim"], seasons: ["all"],
    labels: [{ en: "Penny Loafers", ar: "لوفر بنّي", he: "לופרים" }, { en: "Soft Loafers", ar: "لوفر ناعم", he: "לופרים רכים" }], basePrice: 279, sizes: SZS },
  { category: "accessories", gender: "unisex", shape: "cap", styles: ["casual", "sport", "streetwear"], materials: ["cotton", "wool"], fits: ["regular"], seasons: ["all", "summer"],
    labels: [{ en: "Studio Cap", ar: "قبّعة ستوديو", he: "כובע סטודיו" }, { en: "Wool Cap", ar: "قبّعة صوف", he: "כובע צמר" }], basePrice: 59, sizes: ["One size"] },
  { category: "accessories", gender: "unisex", shape: "bag", styles: ["casual", "formal"], materials: ["leather", "synthetic", "cotton"], fits: ["regular"], seasons: ["all"],
    labels: [{ en: "Canvas Tote", ar: "شنطة قماش", he: "תיק בד" }, { en: "Day Pack", ar: "حقيبة يومية", he: "תיק יום" }], basePrice: 99, sizes: ["One size"] },
];

const PATTERNS: PatternKey[] = ["plain", "stripes", "dots", "texture"];

/** Target mix ≈ men 28 / women 28 / kids 18 / shoes 18 / accessories 8 (sums to 100). */
const CATEGORY_QUOTAS: Record<string, number> = {
  men: 28,
  women: 28,
  kids: 18,
  shoes: 18,
  accessories: 8,
};

function expandBase(base: BaseRow, limit: number, startIndex: number): DemoProduct[] {
  const combos: { style: StyleKey; material: MaterialKey; fit: FitKey }[] = [];
  for (const style of base.styles)
    for (const material of base.materials)
      for (const fit of base.fits) combos.push({ style, material, fit });
  const out: DemoProduct[] = [];
  for (let i = 0; i < limit; i++) {
    const { style, material, fit } = combos[i % combos.length];
    const season = base.seasons[i % base.seasons.length];
    const pattern = PATTERNS[i % PATTERNS.length];
    const label = base.labels[i % base.labels.length];
    const n = startIndex + i + 1;
    const c0 = COLOR_POOL[n % COLOR_POOL.length];
    const c1 = COLOR_POOL[(n + 2) % COLOR_POOL.length];
    const c2 = COLOR_POOL[(n + 4) % COLOR_POOL.length];
    const price = base.basePrice + (i % 5) * 12 + (n % 7) * 3;
    const onSale = n % 4 === 0;
    const featured = n % 10 === 0;
    const stock = n % 17 === 0 ? 0 : n % 11 === 0 ? 2 : 6 + (n % 9);
    out.push({
      slug: `demo-${base.category}-${base.shape}-${String(n).padStart(3, "0")}`,
      category: base.category,
      shape: base.shape,
      gender: base.gender,
      price,
      comparePrice: onSale ? Math.round(price * 1.22) : undefined,
      featured,
      outfitSlot: base.slot ?? outfitSlotFor(base.shape, base.gender),
      name: {
        en: `${label.en} ${STYLE_LABEL[style].en}`,
        ar: `${label.ar} ${STYLE_LABEL[style].ar}`,
        he: `${label.he} ${STYLE_LABEL[style].he}`,
      },
      description: {
        en: `${label.en} in ${MATERIAL_LABEL[material].en}, ${FIT_LABEL[fit].en} fit — ${SEASON_LABEL[season].en} ${STYLE_LABEL[style].en} piece from AboLila.`,
        ar: `${label.ar} من ${MATERIAL_LABEL[material].ar} بقصّة ${FIT_LABEL[fit].ar} — قطعة ${STYLE_LABEL[style].ar} لموسم ${SEASON_LABEL[season].ar} من أبوليلى.`,
        he: `${label.he} מ${MATERIAL_LABEL[material].he}, גזרת ${FIT_LABEL[fit].he} — פריט ${STYLE_LABEL[style].he} לעונת ${SEASON_LABEL[season].he} מבית אבוליילי.`,
      },
      colors: [c0, c1, ...(base.shape === "cap" || base.shape === "bag" ? [] : [c2])].slice(0, 3),
      sizes: base.sizes,
      stockPerVariant: stock,
      style,
      material,
      fit,
      season,
      pattern,
      styleTags: outfitStyleTags(style),
      occasionTags: outfitOccasionTags(style, season),
    });
  }
  return out;
}

function buildDemoProducts(target = DEMO_CATALOG_TARGET): DemoProduct[] {
  const byCat = new Map<string, BaseRow[]>();
  for (const b of CATALOG_BASES) {
    const list = byCat.get(b.category) ?? [];
    list.push(b);
    byCat.set(b.category, list);
  }
  const out: DemoProduct[] = [];
  let global = 0;
  for (const [cat, bases] of byCat) {
    const quota = Math.min(CATEGORY_QUOTAS[cat] ?? 10, Math.max(0, target - out.length));
    if (quota <= 0) break;
    const perBase = Math.max(1, Math.floor(quota / bases.length));
    let remaining = quota;
    bases.forEach((base, bi) => {
      const take = bi === bases.length - 1 ? remaining : Math.min(perBase, remaining);
      if (take <= 0) return;
      const chunk = expandBase(base, take, global);
      global += chunk.length;
      remaining -= chunk.length;
      out.push(...chunk);
    });
  }
  // Top up to exact target by cycling leftover bases
  let bi = 0;
  while (out.length < target) {
    const base = CATALOG_BASES[bi % CATALOG_BASES.length];
    bi++;
    out.push(...expandBase(base, 1, global));
    global += 1;
  }
  return out.slice(0, target);
}

export const demoProducts: DemoProduct[] = buildDemoProducts();

// ───────── Demo customers / orders / returns / media / social (all optional, seeded only with ALLOW_DEMO_SEED) ─────────
export const demoCustomers = [
  { email: "customer1@example.test", name: "Lina Demo", phone: "+970599111111", zone: "west-bank", city: "Ramallah", street: "Main St 12" },
  { email: "customer2@example.test", name: "Omar Demo", phone: "+970599222222", zone: "jerusalem", city: "Jerusalem", street: "Salah Eddin 5" },
  { email: "customer3@example.test", name: "Noa Demo", phone: "+972501333333", zone: "israel", city: "Haifa", street: "Herzl 20" },
];
/** Pick stable demo slugs from the generated catalog (no hardcoded legacy slugs). */
const demoSlug = (cat: string, shape: string, fallbackIndex = 0) =>
  demoProducts.find((p) => p.category === cat && p.shape === shape)?.slug ??
  demoProducts[fallbackIndex]?.slug ??
  "demo-men-tshirt-001";

/** Each demo order = customer index, [productSlug, qty][], final status. */
export const demoOrders: { customer: number; items: [string, number][]; status: "PENDING" | "CONFIRMED" | "PREPARING" | "OUT_FOR_DELIVERY" | "DELIVERED" | "CANCELLED" | "RETURNED"; courier?: number; cashCollected?: boolean }[] = [
  { customer: 0, items: [[demoSlug("men", "tshirt"), 2], [demoSlug("men", "trousers"), 1]], status: "DELIVERED", courier: 0, cashCollected: true },
  { customer: 1, items: [[demoSlug("women", "dress"), 1]], status: "OUT_FOR_DELIVERY", courier: 1 },
  { customer: 2, items: [[demoSlug("shoes", "sneaker"), 1], [demoSlug("accessories", "cap"), 1]], status: "PREPARING" },
  { customer: 0, items: [[demoSlug("kids", "tshirt"), 3]], status: "PENDING" },
  { customer: 1, items: [[demoSlug("men", "jacket"), 1]], status: "CANCELLED" },
  { customer: 2, items: [[demoSlug("men", "hoodie"), 1]], status: "RETURNED", courier: 2, cashCollected: true },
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

const COLOR_LABEL: Record<string, L3> = {
  Black: { en: "Black", ar: "أسود", he: "שחור" },
  White: { en: "White", ar: "أبيض", he: "לבן" },
  Gray: { en: "Gray", ar: "رمادي", he: "אפור" },
  Sand: { en: "Sand", ar: "رملي", he: "חול" },
  Navy: { en: "Navy", ar: "كحلي", he: "כחול כהה" },
  Olive: { en: "Olive", ar: "زيتي", he: "זית" },
  Charcoal: { en: "Charcoal", ar: "فحمي", he: "פחם" },
  Ivory: { en: "Ivory", ar: "عاجي", he: "שנהב" },
};

const CARE_LABEL: L3 = {
  en: "Follow garment care label",
  ar: "اتبع ملصق العناية بالقطعة",
  he: "יש לפעול לפי תווית הטיפול",
};

function pickLocale(labels: L3, locale: string): string {
  if (locale === "ar") return labels.ar;
  if (locale === "he") return labels.he;
  return labels.en;
}

/** Display label for stored catalog keys and demo color names. Unknown values stay as stored. */
export function localizeCatalogTerm(value: string | null | undefined, locale: string): string {
  if (!value) return "";
  const key = value.trim();
  const lower = key.toLowerCase();
  if (lower in STYLE_LABEL) return pickLocale(STYLE_LABEL[lower as StyleKey], locale);
  if (lower in MATERIAL_LABEL) return pickLocale(MATERIAL_LABEL[lower as MaterialKey], locale);
  if (lower in FIT_LABEL) return pickLocale(FIT_LABEL[lower as FitKey], locale);
  if (lower in SEASON_LABEL) return pickLocale(SEASON_LABEL[lower as SeasonKey], locale);
  if (key in COLOR_LABEL) return pickLocale(COLOR_LABEL[key], locale);
  if (key === CARE_LABEL.en) return pickLocale(CARE_LABEL, locale);
  return key;
}
