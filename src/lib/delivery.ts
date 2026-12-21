/**
 * Delivery company and locale helpers for أبوليلى COD operations.
 */

import { deliveryCompanies } from '@/config/store.config'

export type LocalizedCompany = {
  nameAr: string
  nameEn: string
  nameHe: string
}

export function deliveryCompanyLabel(
  company: LocalizedCompany,
  locale: string
): string {
  if (locale === 'ar') return company.nameAr
  if (locale === 'he') return company.nameHe
  return company.nameEn
}

/** Prefer the company relation; otherwise map a stored English (or any) name. */
export function resolveDeliveryCompanyLabel(
  stored: string | null | undefined,
  locale: string,
  company?: LocalizedCompany | null,
): string {
  if (company) return deliveryCompanyLabel(company, locale)
  if (!stored?.trim()) return '—'
  const needle = stored.trim().toLowerCase()
  const match = deliveryCompanies.find(
    (row) =>
      row.nameEn.toLowerCase() === needle ||
      row.nameAr.toLowerCase() === needle ||
      row.nameHe.toLowerCase() === needle,
  )
  if (match) return deliveryCompanyLabel(match, locale)
  return stored.trim()
}

export function localizedZoneName(
  zone: { nameAr: string; nameEn: string; nameHe: string },
  locale: string
): string {
  if (locale === 'ar') return zone.nameAr
  if (locale === 'he') return zone.nameHe
  return zone.nameEn
}

/** Checkout COD notice — exact Arabic line required by product scope */
export const COD_NOTICE = {
  ar: 'طريقة الدفع: نقداً عند الاستلام. يرجى دفع قيمة الطلب لمندوب التوصيل عند وصول الطلب.',
  en: 'Payment method: Cash on delivery. Please pay the order amount to the delivery driver when your order arrives.',
  he: 'אמצעי תשלום: מזומן בעת המסירה. אנא שלמו את סכום ההזמנה לשליח בעת הגעת ההזמנה.',
} as const

export function codNotice(locale: string): string {
  if (locale === 'ar') return COD_NOTICE.ar
  if (locale === 'he') return COD_NOTICE.he
  return COD_NOTICE.en
}

const STORE_NAME_DEFAULTS = {
  en: 'AboLila',
  ar: 'أبوليلى',
  he: 'אבוליילי',
} as const

/** Store brand for UI and print, from settings with locale defaults */
export function storeDisplayName(
  settings: Record<string, string>,
  locale: string
): string {
  if (locale === 'ar') {
    return settings.store_name_ar || STORE_NAME_DEFAULTS.ar
  }
  if (locale === 'he') {
    return settings.store_name_he || STORE_NAME_DEFAULTS.he
  }
  return settings.store_name || STORE_NAME_DEFAULTS.en
}