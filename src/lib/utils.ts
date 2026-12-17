import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatPrice(price: number, locale: string = 'en'): string {
  const currency = locale === 'he' ? 'ILS' : 'USD'
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
  }).format(price)
}

export function formatDate(date: Date | string, locale: string = 'en'): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d)
}

export function generateOrderNumber(): string {
  const timestamp = Date.now().toString(36).toUpperCase()
  const random = Math.random().toString(36).substring(2, 6).toUpperCase()
  return `ORD-${timestamp}-${random}`
}

export function generateSKU(name: string): string {
  const prefix = name.substring(0, 3).toUpperCase().replace(/\s/g, '')
  const random = Math.random().toString(36).substring(2, 8).toUpperCase()
  return `${prefix}-${random}`
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/--+/g, '-')
    .trim()
}

export const ORDER_STATUSES = {
  NEW: { label: 'New', color: 'bg-blue-100 text-blue-800' },
  CONFIRMED: { label: 'Confirmed', color: 'bg-indigo-100 text-indigo-800' },
  PREPARING: { label: 'Preparing', color: 'bg-yellow-100 text-yellow-800' },
  OUT_FOR_DELIVERY: { label: 'Out for Delivery', color: 'bg-purple-100 text-purple-800' },
  DELIVERED: { label: 'Delivered', color: 'bg-green-100 text-green-800' },
  CANCELLED: { label: 'Cancelled', color: 'bg-red-100 text-red-800' },
  RETURNED: { label: 'Returned', color: 'bg-orange-100 text-orange-800' },
} as const

export const PRODUCT_STATUSES = {
  ACTIVE: { label: 'Active', color: 'bg-green-100 text-green-800' },
  DRAFT: { label: 'Draft', color: 'bg-gray-100 text-gray-800' },
  ARCHIVED: { label: 'Archived', color: 'bg-red-100 text-red-800' },
} as const
