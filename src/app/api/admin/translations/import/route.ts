/**
 * @fileoverview Translation import API endpoint
 * 
 * POST /api/admin/translations/import
 * Import translations from JSON file
 * 
 * @module api/admin/translations/import
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { requirePermission } from '@/lib/api-auth'

/**
 * POST /api/admin/translations/import
 * Import translations from JSON
 * 
 * Expected format:
 * {
 *   "en": { "key1": "value1", "key2": "value2" },
 *   "ar": { "key1": "قيمة1", "key2": "قيمة2" },
 *   "he": { "key1": "ערך1", "key2": "ערך2" }
 * }
 */
export async function POST(request: NextRequest) {
  try {
    const auth = await requirePermission('settings.edit')
    if (auth instanceof NextResponse) return auth
    const { user } = auth

    const data = await request.json()
    
    if (!data || typeof data !== 'object') {
      return NextResponse.json(
        { error: 'Invalid JSON format' },
        { status: 400 }
      )
    }

    const locales = ['ar', 'en', 'he']
    let imported = 0
    let errors = 0

    for (const locale of locales) {
      if (!data[locale] || typeof data[locale] !== 'object') continue

      for (const [key, value] of Object.entries(data[locale])) {
        if (typeof value !== 'string') {
          errors++
          continue
        }

        try {
          await prisma.translation.upsert({
            where: {
              key_locale: { key, locale },
            },
            update: { value },
            create: { key, locale, value },
          })
          imported++
        } catch {
          errors++
        }
      }
    }

    // Log the action
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'CREATE',
        entityType: 'Translation',
        entityId: 'import',
        changes: { imported, errors },
      },
    })

    return NextResponse.json({
      success: true,
      imported,
      errors,
      message: `Imported ${imported} translations${errors > 0 ? `, ${errors} errors` : ''}`,
    })
  } catch (error) {
    console.error('Translation import error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
