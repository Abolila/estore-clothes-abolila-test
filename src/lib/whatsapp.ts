/**
 * WhatsApp helpers. Number comes from store config / env — never hardcode a live number.
 * Invalid or placeholder numbers hide the action.
 */
import { contact } from "@/config/store.config";

const PLACEHOLDER = /x{3,}|123456789|000000000/i;

export type WhatsAppIntent = "general" | "product" | "order" | "delivery";

export function normalizeWhatsAppNumber(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const digits = raw.replace(/[^\d]/g, "");
  if (digits.length < 10 || digits.length > 15) return null;
  if (PLACEHOLDER.test(raw) || PLACEHOLDER.test(digits)) return null;
  if (/^0+$/.test(digits)) return null;
  return digits;
}

export function getConfiguredWhatsAppNumber(): string | null {
  return normalizeWhatsAppNumber(contact.whatsapp);
}

const MESSAGES: Record<WhatsAppIntent, Record<string, string>> = {
  general: {
    ar: "مرحباً أبوليلى، لدي سؤال.",
    en: "Hi AboLila, I have a question.",
    he: "שלום אבוליילי, יש לי שאלה.",
  },
  product: {
    ar: "مرحباً أبوليلى، أريد الاستفسار عن منتج.",
    en: "Hi AboLila, I have a product question.",
    he: "שלום אבוליילי, יש לי שאלה על מוצר.",
  },
  order: {
    ar: "مرحباً أبوليلى، أريد الاستفسار عن طلبي.",
    en: "Hi AboLila, I have a question about my order.",
    he: "שלום אבוליילי, יש לי שאלה על ההזמנה שלי.",
  },
  delivery: {
    ar: "مرحباً أبوليلى، أريد الاستفسار عن التوصيل.",
    en: "Hi AboLila, I have a delivery question.",
    he: "שלום אבוליילי, יש לי שאלה על המשלוח.",
  },
};

export function whatsappMessage(intent: WhatsAppIntent, locale: string): string {
  const pack = MESSAGES[intent];
  return pack[locale] || pack.en;
}

export function buildWhatsAppUrl(
  intent: WhatsAppIntent,
  locale: string,
  number = getConfiguredWhatsAppNumber(),
): string | null {
  const digits = normalizeWhatsAppNumber(number);
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(whatsappMessage(intent, locale))}`;
}
