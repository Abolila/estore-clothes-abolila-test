'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  MagnifyingGlassIcon,
  ArrowDownTrayIcon,
  ArrowUpTrayIcon,
  CheckIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { cn } from '@/lib/utils';
import { pickLocale } from '@/lib/admin-copy';

interface TranslationEntry {
  key: string;
  en: string;
  ar: string;
  he: string;
  modified?: boolean;
}

const LOCALES = ['en', 'ar', 'he'] as const;
const LOCALE_NAMES = {
  en: 'English',
  ar: 'العربية',
  he: 'עברית',
};

/**
 * Admin page for managing translations
 * 
 * Features:
 * - View all translation keys
 * - Edit values for each locale side by side
 * - Search/filter by key
 * - Import/export as JSON
 */
export default function TranslationsAdminPage() {
  const { locale } = useParams();
  const pageLocale = String(locale || 'en');
  const L = (en: string, ar: string, he: string) => pickLocale(pageLocale, en, ar, he);
  const [translations, setTranslations] = useState<TranslationEntry[]>([]);
  const [filteredTranslations, setFilteredTranslations] = useState<TranslationEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Fetch all translations
  const fetchTranslations = useCallback(async () => {
    setLoading(true);
    try {
      // Get all keys
      const keysRes = await fetch('/api/translations?keys=all');
      const { keys } = await keysRes.json();

      // Get translations for each locale
      const localeData: Record<string, Record<string, string>> = {};
      for (const loc of LOCALES) {
        const res = await fetch(`/api/translations?locale=${loc}`);
        const { translations: trans } = await res.json();
        localeData[loc] = trans;
      }

      // Combine into entries
      const entries: TranslationEntry[] = keys.map((key: string) => ({
        key,
        en: localeData.en[key] || '',
        ar: localeData.ar[key] || '',
        he: localeData.he[key] || '',
      }));

      setTranslations(entries);
      setFilteredTranslations(entries);
    } catch (error) {
      console.error('Failed to fetch translations:', error);
      setMessage({ type: 'error', text: L('Failed to load translations', 'تعذر تحميل الترجمات', 'טעינת התרגומים נכשלה') });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTranslations();
  }, [fetchTranslations]);

  // Filter translations by search query
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredTranslations(translations);
    } else {
      const query = searchQuery.toLowerCase();
      setFilteredTranslations(
        translations.filter(t =>
          t.key.toLowerCase().includes(query) ||
          t.en.toLowerCase().includes(query) ||
          t.ar.includes(query) ||
          t.he.includes(query)
        )
      );
    }
  }, [searchQuery, translations]);

  // Update a single translation
  const updateTranslation = async (key: string, loc: string, value: string) => {
    // Update local state
    setTranslations(prev =>
      prev.map(t =>
        t.key === key ? { ...t, [loc]: value, modified: true } : t
      )
    );
  };

  // Save modified translations
  const saveChanges = async () => {
    const modified = translations.filter(t => t.modified);
    if (modified.length === 0) return;

    setSaving(true);
    try {
      const updates: { key: string; locale: string; value: string }[] = [];
      
      for (const entry of modified) {
        for (const loc of LOCALES) {
          updates.push({
            key: entry.key,
            locale: loc,
            value: entry[loc],
          });
        }
      }

      await fetch('/api/translations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ translations: updates }),
      });

      // Clear modified flags
      setTranslations(prev =>
        prev.map(t => ({ ...t, modified: false }))
      );

      setMessage({ type: 'success', text: L(`Saved ${modified.length} translations`, `تم حفظ ${modified.length} ترجمات`, `נשמרו ${modified.length} תרגומים`) });
    } catch (error) {
      setMessage({ type: 'error', text: L('Failed to save translations', 'تعذر حفظ الترجمات', 'שמירת התרגומים נכשלה') });
    } finally {
      setSaving(false);
    }
  };

  // Export translations for a locale
  const exportLocale = async (loc: string) => {
    try {
      const res = await fetch(`/api/translations?locale=${loc}&format=nested`);
      const { translations: data } = await res.json();
      
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `translations-${loc}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      setMessage({ type: 'error', text: L('Failed to export translations', 'تعذر تصدير الترجمات', 'ייצוא התרגומים נכשל') });
    }
  };

  // Import translations from file
  const importLocale = async (loc: string, file: File) => {
    try {
      const text = await file.text();
      const data = JSON.parse(text);

      await fetch('/api/translations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locale: loc, import: data }),
      });

      setMessage({ type: 'success', text: L(`Imported translations for ${LOCALE_NAMES[loc as keyof typeof LOCALE_NAMES]}`, `تم استيراد ترجمات ${LOCALE_NAMES[loc as keyof typeof LOCALE_NAMES]}`, `יובאו תרגומים עבור ${LOCALE_NAMES[loc as keyof typeof LOCALE_NAMES]}`) });
      fetchTranslations();
    } catch (error) {
      setMessage({ type: 'error', text: L('Failed to import translations. Check file format.', 'تعذر استيراد الترجمات. تحقق من صيغة الملف.', 'ייבוא התרגומים נכשל. בדקו את פורמט הקובץ.') });
    }
  };

  const modifiedCount = translations.filter(t => t.modified).length;

  return (
    <div className="min-h-screen bg-primary-50">
      {/* Header */}
      <header className="bg-white border-b sticky top-16 z-10">
        <div className="mx-auto w-full px-0 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-2xl font-display">{L('Translation Manager', 'مدير الترجمات', 'מנהל תרגומים')}</h1>
            <div className="flex flex-wrap items-center gap-3">
              {modifiedCount > 0 && (
                <span className="text-sm text-orange-600">
                  {L(`${modifiedCount} unsaved changes`, `${modifiedCount} تغييرات غير محفوظة`, `${modifiedCount} שינויים שלא נשמרו`)}
                </span>
              )}
              <button
                onClick={saveChanges}
                disabled={saving || modifiedCount === 0}
                className={cn(
                  'min-h-11 whitespace-nowrap px-4 py-2 rounded-lg font-medium transition-colors',
                  modifiedCount > 0
                    ? 'bg-black text-white hover:bg-primary-800'
                    : 'bg-primary-200 text-primary-700 cursor-not-allowed'
                )}
              >
                {saving ? L('Saving...', 'جاري الحفظ...', 'שומר...') : L('Save Changes', 'حفظ التغييرات', 'שמירת שינויים')}
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto w-full min-w-0 py-4">
        {/* Message */}
        {message && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn(
              'mb-4 p-4 rounded-lg flex items-center justify-between',
              message.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
            )}
          >
            <span>{message.text}</span>
            <button onClick={() => setMessage(null)}>
              <XMarkIcon className="w-5 h-5" />
            </button>
          </motion.div>
        )}

        {/* Toolbar */}
        <div className="bg-white rounded-lg p-4 mb-6 flex flex-col md:flex-row gap-4">
          {/* Search */}
          <div className="relative flex-1">
            <MagnifyingGlassIcon className="absolute start-3 top-1/2 -translate-y-1/2 w-5 h-5 text-primary-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={L('Search by key or value...', 'ابحث بالمفتاح أو القيمة...', 'חיפוש לפי מפתח או ערך...')}
              className="min-h-11 w-full ps-10 pe-4 py-2 border border-primary-200 rounded-lg focus:outline-none focus:border-black"
            />
          </div>

          {/* Import/Export */}
          <div className="flex flex-wrap items-center gap-2">
            {LOCALES.map((loc) => (
              <div key={loc} className="flex items-center gap-1">
                <button
                  onClick={() => exportLocale(loc)}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center hover:bg-primary-100 rounded-lg transition-colors"
                  title={`Export ${LOCALE_NAMES[loc]}`}
                >
                  <ArrowDownTrayIcon className="w-5 h-5" />
                </button>
                <label className="inline-flex min-h-11 min-w-11 items-center justify-center hover:bg-primary-100 rounded-lg transition-colors cursor-pointer">
                  <ArrowUpTrayIcon className="w-5 h-5" />
                  <input
                    type="file"
                    accept=".json"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) importLocale(loc, file);
                      e.target.value = '';
                    }}
                  />
                </label>
                <span className="text-xs text-primary-500 uppercase">{loc}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Translations Table */}
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block w-8 h-8 border-4 border-primary-300 border-t-black rounded-full animate-spin" />
            <p className="mt-4 text-primary-500">{L('Loading translations...', 'جاري تحميل الترجمات...', 'טוען תרגומים...')}</p>
          </div>
        ) : (
          <div className="bg-white rounded-lg overflow-hidden shadow-sm">
            <div className="space-y-3 p-3 md:hidden">
              {filteredTranslations.map((entry) => (
                <div
                  key={entry.key}
                  className={cn(
                    'space-y-2 rounded-lg border p-3',
                    entry.modified && 'bg-yellow-50'
                  )}
                >
                  <code className="block break-all text-xs bg-primary-100 px-2 py-1 rounded">
                    {entry.key}
                  </code>
                  <label className="block space-y-1">
                    <span className="text-xs text-primary-500">{L('English', 'الإنجليزية', 'אנגלית')}</span>
                    <input
                      type="text"
                      value={entry.en}
                      onChange={(e) => updateTranslation(entry.key, 'en', e.target.value)}
                      className="min-h-11 w-full rounded border border-primary-200 px-2 py-2 focus:border-black focus:outline-none"
                    />
                  </label>
                  <label className="block space-y-1" dir="rtl">
                    <span className="text-xs text-primary-500">العربية</span>
                    <input
                      type="text"
                      value={entry.ar}
                      onChange={(e) => updateTranslation(entry.key, 'ar', e.target.value)}
                      className="min-h-11 w-full rounded border border-primary-200 px-2 py-2 text-right focus:border-black focus:outline-none"
                      dir="rtl"
                    />
                  </label>
                  <label className="block space-y-1" dir="rtl">
                    <span className="text-xs text-primary-500">עברית</span>
                    <input
                      type="text"
                      value={entry.he}
                      onChange={(e) => updateTranslation(entry.key, 'he', e.target.value)}
                      className="min-h-11 w-full rounded border border-primary-200 px-2 py-2 text-right focus:border-black focus:outline-none"
                      dir="rtl"
                    />
                  </label>
                </div>
              ))}
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-primary-50 border-b">
                    <th className="text-left py-3 px-4 font-medium w-1/4">{L('Key', 'المفتاح', 'מפתח')}</th>
                    <th className="text-left py-3 px-4 font-medium">
                      {L('English', 'الإنجليزية', 'אנגלית')}
                    </th>
                    <th className="text-right py-3 px-4 font-medium" dir="rtl">
                      العربية
                    </th>
                    <th className="text-right py-3 px-4 font-medium" dir="rtl">
                      עברית
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTranslations.map((entry, index) => (
                    <tr
                      key={entry.key}
                      className={cn(
                        'border-b transition-colors',
                        entry.modified && 'bg-yellow-50',
                        index % 2 === 0 ? 'bg-white' : 'bg-primary-50/50'
                      )}
                    >
                      <td className="py-2 px-4">
                        <code className="text-xs bg-primary-100 px-2 py-1 rounded">
                          {entry.key}
                        </code>
                      </td>
                      <td className="py-2 px-4">
                        <input
                          type="text"
                          value={entry.en}
                          onChange={(e) => updateTranslation(entry.key, 'en', e.target.value)}
                          className="w-full px-2 py-1 border border-transparent hover:border-primary-200 focus:border-black focus:outline-none rounded"
                        />
                      </td>
                      <td className="py-2 px-4" dir="rtl">
                        <input
                          type="text"
                          value={entry.ar}
                          onChange={(e) => updateTranslation(entry.key, 'ar', e.target.value)}
                          className="w-full px-2 py-1 border border-transparent hover:border-primary-200 focus:border-black focus:outline-none rounded text-right"
                          dir="rtl"
                        />
                      </td>
                      <td className="py-2 px-4" dir="rtl">
                        <input
                          type="text"
                          value={entry.he}
                          onChange={(e) => updateTranslation(entry.key, 'he', e.target.value)}
                          className="w-full px-2 py-1 border border-transparent hover:border-primary-200 focus:border-black focus:outline-none rounded text-right"
                          dir="rtl"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {filteredTranslations.length === 0 && (
              <div className="text-center py-12 text-primary-500">
                {searchQuery
                  ? L('No translations match your search', 'لا توجد ترجمات تطابق البحث', 'אין תרגומים התואמים לחיפוש')
                  : L('No translations found', 'لا توجد ترجمات', 'לא נמצאו תרגומים')}
              </div>
            )}

            <div className="p-4 bg-primary-50 border-t text-sm text-primary-500">
              {L(
                `Showing ${filteredTranslations.length} of ${translations.length} translations`,
                `عرض ${filteredTranslations.length} من ${translations.length} ترجمة`,
                `מוצגים ${filteredTranslations.length} מתוך ${translations.length} תרגומים`
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
