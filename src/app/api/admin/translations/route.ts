/**
 * @fileoverview Translation management API endpoints
 * 
 * GET /api/admin/translations - List all translations
 * PUT /api/admin/translations - Update translation(s)
 * POST /api/admin/translations - Create new translation
 * 
 * @module api/admin/translations
 */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { z } from 'zod'

const translationSchema = z.object({
  key: z.string().min(1).max(200),
  locale: z.enum(['ar', 'en', 'he']),
  value: z.string(),
})

/**
 * GET /api/admin/translations
 * List all translations with optional filters
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getSession()
    if (!user || !['ADMIN', 'STAFF'].includes(user.role)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const locale = searchParams.get('locale')
    const search = searchParams.get('search')

    const where: Record<string, unknown> = {}

    if (locale) {
      where.locale = locale
    }

    if (search) {
      where.OR = [
        { key: { contains: search } },
        { value: { contains: search } },
      ]
    }

    const translations = await prisma.translation.findMany({
      where,
      orderBy: { key: 'asc' },
    })

    // Group by key for easier frontend handling
    const grouped: Record<string, Record<string, { id: string; value: string }>> = {}
    
    translations.forEach((t) => {
      if (!grouped[t.key]) {
        grouped[t.key] = {}
      }
      grouped[t.key][t.locale] = { id: t.id, value: t.value }
    })

    return NextResponse.json({ translations, grouped })
  } catch (error) {
    console.error('Translations GET error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/admin/translations
 * Create a new translation
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getSession()
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const data = await request.json()
    
    // Can create single or batch
    const items = Array.isArray(data) ? data : [data]
    
    const created = []
    for (const item of items) {
      const parsed = translationSchema.safeParse(item)
      if (!parsed.success) {
        return NextResponse.json(
          { error: 'Invalid data', details: parsed.error.issues },
          { status: 400 }
        )
      }

      const translation = await prisma.translation.upsert({
        where: {
          key_locale: {
            key: parsed.data.key,
            locale: parsed.data.locale,
          },
        },
        update: { value: parsed.data.value },
        create: parsed.data,
      })
      created.push(translation)
    }

    return NextResponse.json({ translations: created }, { status: 201 })
  } catch (error) {
    console.error('Translations POST error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * PUT /api/admin/translations
 * Update existing translations
 */
export async function PUT(request: NextRequest) {
  try {
    const user = await getSession()
    if (!user || !['ADMIN', 'STAFF'].includes(user.role)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const data = await request.json()
    
    // Can update single or batch
    const items = Array.isArray(data) ? data : [data]
    
    const updated = []
    for (const item of items) {
      if (!item.id && (!item.key || !item.locale)) {
        continue
      }

      if (item.id) {
        const translation = await prisma.translation.update({
          where: { id: item.id },
          data: { value: item.value },
        })
        updated.push(translation)
      } else {
        const translation = await prisma.translation.upsert({
          where: {
            key_locale: {
              key: item.key,
              locale: item.locale,
            },
          },
          update: { value: item.value },
          create: {
            key: item.key,
            locale: item.locale,
            value: item.value,
          },
        })
        updated.push(translation)
      }
    }

    // Log the action
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'UPDATE',
        entity: 'Translation',
        newValue: JSON.stringify({ count: updated.length }),
      },
    })

    return NextResponse.json({ translations: updated })
  } catch (error) {
    console.error('Translations PUT error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
