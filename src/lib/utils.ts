import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(
  price: number | string,
  locale: string = "ar",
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

export const fibonacciSpacing = {
  xs: 8,
  sm: 13,
  md: 21,
  lg: 34,
  xl: 55,
} as const;
