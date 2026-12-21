import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(
  price: number | string,
  locale: string = "en",
  currency: string = "ILS"
): string {
  const numPrice = typeof price === "string" ? parseFloat(price) : price;
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
  }).format(numPrice);
}

export function generateOrderNumber(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const datePart = `${year}${month}${day}`;
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `ABL-${datePart}-${random}`;
}

export function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\w\-]+/g, "")
    .replace(/\-\-+/g, "-")
    .replace(/^-+/, "")
    .replace(/-+$/, "");
}

export function validatePhone(phone: string): {
  valid: boolean;
  type?: "palestinian" | "israeli";
} {
  const palestinianRegex = /^\+970[0-9]{9}$/;
  const israeliRegex = /^\+972[0-9]{9}$/;

  if (palestinianRegex.test(phone)) {
    return { valid: true, type: "palestinian" };
  }
  if (israeliRegex.test(phone)) {
    return { valid: true, type: "israeli" };
  }
  return { valid: false };
}

/** Normalize local 05… numbers to +972/+970 for storage and tracking. */
export function normalizePhone(phone: string): string | null {
  let cleaned = phone.replace(/[\s\-()]/g, "");
  if (/^970[0-9]{9}$/.test(cleaned) || /^972[0-9]{9}$/.test(cleaned)) {
    cleaned = `+${cleaned}`;
  }
  if (validatePhone(cleaned).valid) return cleaned;
  if (/^0(59|56)[0-9]{7}$/.test(cleaned)) {
    const intl = `+970${cleaned.slice(1)}`;
    return validatePhone(intl).valid ? intl : null;
  }
  if (/^05[0-9]{8}$/.test(cleaned)) {
    const intl = `+972${cleaned.slice(1)}`;
    return validatePhone(intl).valid ? intl : null;
  }
  return null;
}

export const fibonacciSpacing = {
  xs: 8,
  sm: 13,
  md: 21,
  lg: 34,
  xl: 55,
} as const;

export function normalizeArabic(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u064B-\u065F]/g, "")
    .replace(/[أإآا]/g, "ا")
    .replace(/[ة]/g, "ه")
    .replace(/[ى]/g, "ي")
    .toLowerCase()
    .trim();
}

export function getDiscountPercent(price: number, comparePrice: number): number {
  if (!comparePrice || comparePrice <= price) return 0;
  return Math.round(((comparePrice - price) / comparePrice) * 100);
}

export function formatDate(date: Date | string, locale: string = "en"): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function debounce<T extends (...args: Parameters<T>) => ReturnType<T>>(
  func: T,
  wait: number,
): (...args: Parameters<T>) => void {
  let timeout: ReturnType<typeof setTimeout> | null = null;
  return (...args: Parameters<T>) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

export function generateSKU(name: string): string {
  const prefix = name.substring(0, 3).toUpperCase().replace(/\s/g, "");
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `${prefix}-${random}`;
}

export const PRODUCT_STATUSES = {
  ACTIVE: { label: "Active", color: "bg-green-100 text-green-800" },
  DRAFT: { label: "Draft", color: "bg-gray-100 text-gray-800" },
  ARCHIVED: { label: "Archived", color: "bg-red-100 text-red-800" },
} as const;

export const ORDER_STATUSES = {
  PENDING: { label: "Pending", color: "bg-yellow-100 text-yellow-800" },
  NEW: { label: "New", color: "bg-blue-100 text-blue-800" },
  CONFIRMED: { label: "Confirmed", color: "bg-indigo-100 text-indigo-800" },
  PROCESSING: { label: "Processing", color: "bg-purple-100 text-purple-800" },
  PREPARING: { label: "Preparing", color: "bg-yellow-100 text-yellow-800" },
  SHIPPED: { label: "Shipped", color: "bg-purple-100 text-purple-800" },
  OUT_FOR_DELIVERY: { label: "Out for Delivery", color: "bg-purple-100 text-purple-800" },
  DELIVERED: { label: "Delivered", color: "bg-green-100 text-green-800" },
  CANCELLED: { label: "Cancelled", color: "bg-red-100 text-red-800" },
  RETURNED: { label: "Returned", color: "bg-orange-100 text-orange-800" },
} as const;
