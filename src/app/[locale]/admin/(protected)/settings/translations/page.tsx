/**
 * @fileoverview Translation management page
 * 
 * Features:
 * - Table with all translation keys
 * - Three columns for ar/en/he values
 * - Inline editing
 * - Search by key or value
 * - Filter by locale
 * - Add new translation key
 * - Import/export JSON
 * 
 * @module app/[locale]/admin/settings/translations/page
 */

import { Suspense } from 'react'
import { prisma } from '@/lib/db'
import { TranslationsManager } from './TranslationsManager'
import { AdminPageGate } from '@/components/admin/AdminPageGate'
import { adminCopy } from '@/lib/admin-copy'

interface TranslationsPageProps {
  params: Promise<{ locale: string }>
}

async function getTranslations() {
  const translations = await prisma.translation.findMany({
    orderBy: { key: 'asc' },
  })

  // Group by key
  const grouped: Record<string, Record<string, { id: string; value: string }>> = {}
  
  translations.forEach((t) => {
    if (!grouped[t.key]) {
      grouped[t.key] = {}
    }
    grouped[t.key][t.locale] = { id: t.id, value: t.value }
  })

  return { translations, grouped }
}

export default async function TranslationsPage({
  params,
}: TranslationsPageProps) {
  const { locale } = await params
  const copy = adminCopy(locale)
  const { grouped } = await getTranslations()

  return (
    <AdminPageGate locale={locale} route="translations">
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">{copy.translations}</h1>
        <p className="text-muted-foreground">
          {copy.translationsHint}
        </p>
      </div>

      <Suspense fallback={<div>{locale === 'ar' ? 'جاري التحميل…' : locale === 'he' ? 'טוען…' : 'Loading...'}</div>}>
        <TranslationsManager initialData={grouped} locale={locale} />
      </Suspense>
    </div>
    </AdminPageGate>
  )
}
