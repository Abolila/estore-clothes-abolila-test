/**
 * Homepage fashion slides — edit this list to change the storefront hero.
 *
 * First entry is the current homepage hero and must stay first unless the
 * original catalog photo is intentionally replaced.
 *
 * To add, remove, or reorder a fashion slide:
 * 1. Put the photo in public/images/homepage/ (or reuse a public /images/ path).
 * 2. Add or edit one object in `homepageSlides`.
 * 3. Keep `alt` text in Arabic, English, and Hebrew.
 *
 * Photos cover current fashion for Palestine, Turkey, and the Arab community
 * in Israel: women's modest wear, men's everyday looks, kids, and family.
 * Do not add the separate family portrait from media/family-campaign/.
 */

import type { L3 } from "@/config/store.config";

export type HomepageSlide = {
  id: string;
  src: string;
  alt: L3;
  /** Portrait fashion photos keep faces with `top`. Landscape group photos use `center`. */
  focus?: "top" | "center";
};

export const homepageSlides: HomepageSlide[] = [
  {
    id: "current-hero",
    src: "/images/products/real/dress-1.jpg",
    alt: {
      ar: "فستان الموسم في واجهة أبوليلى",
      en: "Season dress on the AboLila homepage",
      he: "שמלת העונה בדף הבית של אבוליילי",
    },
  },
  {
    id: "abaya-reference",
    src: "/images/homepage/abaya-reference.jpg",
    alt: {
      ar: "عباية سوداء مع حجاب في فناء حجري",
      en: "Black abaya and hijab in a stone courtyard",
      he: "עבאיה שחורה עם חיג'אב בחצר אבן",
    },
  },
  {
    id: "hijabi-abaya-black",
    src: "/images/homepage/hijabi-abaya-black.jpg",
    alt: {
      ar: "إطلالة نسائية بعباية سوداء",
      en: "Women's look in a black abaya",
      he: "מראה נשי בעבאיה שחורה",
    },
  },
  {
    id: "hijabi-abaya-color",
    src: "/images/homepage/hijabi-abaya-color.jpg",
    alt: {
      ar: "إطلالة نسائية بعباية ملونة وحجاب",
      en: "Women's look in a colored abaya and hijab",
      he: "מראה נשי בעבאיה צבעונית עם חיג'אב",
    },
  },
  {
    id: "young-man-black",
    src: "/images/homepage/young-man-black.jpg",
    alt: {
      ar: "إطلالة شبابية بالأسود",
      en: "Young men's look in black",
      he: "מראה צעיר בשחור",
    },
  },
  {
    id: "young-man-white",
    src: "/images/homepage/young-man-white.jpg",
    alt: {
      ar: "إطلالة شبابية بالكتان الأبيض",
      en: "Young men's look in white linen",
      he: "מראה צעיר בפשתן לבן",
    },
  },
  {
    id: "young-man-oversized",
    src: "/images/homepage/young-man-oversized.jpg",
    alt: {
      ar: "إطلالة شبابية بهودي واسع",
      en: "Young men's oversized hoodie look",
      he: "מראה צעיר עם קפוצ'ון רחב",
    },
  },
  {
    id: "kids-neat",
    src: "/images/homepage/kids-neat.jpg",
    alt: {
      ar: "ملابس أطفال أنيقة",
      en: "Neat kids' clothing",
      he: "בגדי ילדים מסודרים",
    },
    focus: "center",
  },
  {
    id: "kids-casual",
    src: "/images/homepage/kids-casual.jpg",
    alt: {
      ar: "ملابس أطفال يومية",
      en: "Casual kids' clothing",
      he: "בגדי ילדים יומיומיים",
    },
    focus: "center",
  },
  {
    id: "family-soft",
    src: "/images/homepage/family-soft.jpg",
    alt: {
      ar: "إطلالة عائلية ناعمة",
      en: "Soft family fashion look",
      he: "מראה משפחתי רך",
    },
    focus: "center",
  },
];

export function resolveHomepageSlides(currentHeroSrc?: string | null): HomepageSlide[] {
  const firstDefault = homepageSlides[0];
  if (!firstDefault) return [];
  const heroSrc = currentHeroSrc?.trim() || firstDefault.src;
  const matched = homepageSlides.find((slide) => slide.src === heroSrc);
  const first: HomepageSlide = matched ?? { ...firstDefault, src: heroSrc };
  return [first, ...homepageSlides.filter((slide) => slide.src !== first.src && slide.id !== first.id)];
}

export function pickSlideAlt(locale: string, alt: L3): string {
  if (locale === "ar") return alt.ar || alt.en || alt.he;
  if (locale === "he") return alt.he || alt.en || alt.ar;
  return alt.en || alt.ar || alt.he;
}
