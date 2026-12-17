/**
 * @fileoverview Translation export API endpoint
 * 
 * GET /api/admin/translations/export
 * Export translations as JSON file
 * 
 * @module api/admin/translations/export
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getSession } from '@/lib/auth'

/**
 * GET /api/admin/translations/export
 * Export all translations as JSON
 * 
 * Query params:
 * - locale: Filter by specific locale
 * - format: 'nested' (default) or 'flat'
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getSession()
    if (!user || !['ADMIN', 'STAFF'].includes(user.role)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const locale = searchParams.get('locale')
    const format = searchParams.get('format') || 'nested'

    const where: Record<string, unknown> = {}
    if (locale) {
      where.locale = locale
    }

    const translations = await prisma.translation.findMany({
      where,
      orderBy: { key: 'asc' },
    })

    let exportData: Record<string, unknown>

    if (format === 'flat') {
      // Flat format: { "en.key1": "value1", "ar.key1": "قيمة1" }
      exportData = {}
      translations.forEach((t) => {
        (exportData as Record<string, string>)[`${t.locale}.${t.key}`] = t.value
      })
    } else {
      // Nested format: { "en": { "key1": "value1" }, "ar": { "key1": "قيمة1" } }
      exportData = { ar: {}, en: {}, he: {} }
      translations.forEach((t) => {
        (exportData[t.locale] as Record<string, string>)[t.key] = t.value
      })
    }

    // Return as downloadable JSON file
    const fileName = `translations_${new Date().toISOString().split('T')[0]}.json`
    
    return new NextResponse(JSON.stringify(exportData, null, 2), {
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="${fileName}"`,
      },
    })
  } catch (error) {
    console.error('Translation export error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
