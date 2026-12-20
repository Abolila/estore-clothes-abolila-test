import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requirePermission } from '@/lib/api-auth';
import {
  getTranslations,
  updateTranslation,
  bulkUpdateTranslations,
  getAllTranslationKeys,
  exportTranslations,
  importTranslations,
  invalidateTranslationCache,
} from '@/lib/translations';

/**
 * GET /api/translations
 * 
 * Query params:
 * - locale: Language code (required)
 * - format: "flat" (default) or "nested"
 * - keys: "all" to get list of all keys
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const locale = searchParams.get('locale');
    const format = searchParams.get('format') || 'flat';
    const keys = searchParams.get('keys');

    // Return all unique keys — admin translation manager only
    if (keys === 'all') {
      const auth = await requirePermission('translations.view');
      if (auth instanceof NextResponse) return auth;
      const allKeys = await getAllTranslationKeys();
      return NextResponse.json({ keys: allKeys });
    }

    if (!locale) {
      return NextResponse.json(
        { error: 'locale parameter is required' },
        { status: 400 }
      );
    }

    if (format === 'nested') {
      const nested = await exportTranslations(locale);
      return NextResponse.json({ translations: nested, locale });
    }

    const translations = await getTranslations(locale);
    return NextResponse.json({ translations, locale });
  } catch (error) {
    console.error('Translations GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch translations' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/translations
 * 
 * Body:
 * - Single update: { key: string, locale: string, value: string }
 * - Bulk update: { translations: [{ key, locale, value }] }
 * - Import: { locale: string, import: Record<string, any> }
 */
export async function POST(request: NextRequest) {
  const auth = await requirePermission('translations.edit');
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await request.json();

    // Import mode
    if (body.import && body.locale) {
      await importTranslations(body.locale, body.import);
      invalidateTranslationCache(body.locale);
      return NextResponse.json({ success: true, message: 'Translations imported' });
    }

    // Bulk update
    if (body.translations && Array.isArray(body.translations)) {
      await bulkUpdateTranslations(body.translations);
      invalidateTranslationCache();
      return NextResponse.json({ 
        success: true, 
        updated: body.translations.length 
      });
    }

    // Single update
    if (body.key && body.locale && body.value !== undefined) {
      const result = await updateTranslation(body.key, body.locale, body.value);
      return NextResponse.json({ success: true, translation: result });
    }

    return NextResponse.json(
      { error: 'Invalid request body' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Translations POST error:', error);
    return NextResponse.json(
      { error: 'Failed to update translations' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/translations
 * 
 * Body: { key: string, locale: string }
 */
export async function DELETE(request: NextRequest) {
  const auth = await requirePermission('translations.edit');
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await request.json();
    
    if (!body.key || !body.locale) {
      return NextResponse.json(
        { error: 'key and locale are required' },
        { status: 400 }
      );
    }

    await prisma.translation.delete({
      where: { key_locale: { key: body.key, locale: body.locale } },
    });

    invalidateTranslationCache(body.locale);
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Translations DELETE error:', error);
    return NextResponse.json(
      { error: 'Failed to delete translation' },
      { status: 500 }
    );
  }
}
