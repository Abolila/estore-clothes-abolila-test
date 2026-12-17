import { getRequestConfig } from 'next-intl/server'
import { notFound } from 'next/navigation'

export const locales = ['en', 'ar', 'he'] as const
export type Locale = (typeof locales)[number]

export const defaultLocale: Locale = 'en'

export const localeNames: Record<Locale, string> = {
  en: 'English',
  ar: 'العربية',
  he: 'עברית',
}

export const rtlLocales: Locale[] = ['ar', 'he']

export function isRtl(locale: string): boolean {
  return rtlLocales.includes(locale as Locale)
}

export default getRequestConfig(async ({ requestLocale }) => {
  const locale = await requestLocale
  const validLocale = locale as Locale
  if (!locale || !locales.includes(validLocale)) notFound()

  return {
    locale: validLocale,
    messages: (await import(`./messages/${validLocale}.json`)).default,
  }
})