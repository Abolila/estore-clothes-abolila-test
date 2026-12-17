/**
 * @fileoverview Root layout for locale-based routing
 * 
 * This layout wraps all pages with:
 * - next-intl provider for translations
 * - RTL support for Arabic and Hebrew
 * - Base HTML structure
 * 
 * @module app/[locale]/layout
 */

import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { NextIntlClientProvider } from 'next-intl'
import { getMessages, setRequestLocale } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { locales, isRtl, type Locale } from '@/i18n'
import '../globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'ABOLILA Store',
  description: 'Admin Panel for ABOLILA Clothing Store',
}

interface RootLayoutProps {
  children: React.ReactNode
  params: { locale: string }
}

/**
 * Root layout component with i18n support
 * @param props - Layout props including children and locale params
 * @returns The wrapped page with providers
 */
export default async function RootLayout({
  children,
  params: { locale },
}: RootLayoutProps) {
  if (!locales.includes(locale as Locale)) {
    notFound()
  }

  setRequestLocale(locale)
  const messages = await getMessages()
  const dir = isRtl(locale) ? 'rtl' : 'ltr'

  return (
    <html lang={locale} dir={dir}>
      <body className={inter.className}>
        <NextIntlClientProvider messages={messages}>
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
