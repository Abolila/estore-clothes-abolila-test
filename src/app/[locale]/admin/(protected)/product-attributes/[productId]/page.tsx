'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { facetLabel, pickLocale } from '@/lib/admin-copy';

const CARE_VALUE = 'Follow garment care label'

interface AttributeField {
  key: string;
  label: string;
  type: string;
  options: string[] | null;
  value: string;
}

function optionLabel(value: string, locale: string) {
  return facetLabel(value, locale)
}

function fieldAsSelect(attr: AttributeField): string[] | null {
  if (attr.type === 'select' && attr.options?.length) return attr.options
  if (attr.key === 'care') return [CARE_VALUE]
  return null
}

export default function EditProductAttributesPage() {
  const { locale, productId } = useParams();
  const pageLocale = String(locale || 'en');
  const L = (en: string, ar: string, he: string) => pickLocale(pageLocale, en, ar, he);
  const [attributes, setAttributes] = useState<AttributeField[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(
      `/api/product-attributes?productId=${productId}&locale=${locale}`
    );
    const data = await res.json();
    setAttributes(data.attributes || []);
    setLoading(false);
  }, [productId, locale]);

  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    setSaving(true);
    setMessage(null);
    const res = await fetch('/api/product-attributes', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId,
        values: attributes.map((a) => ({ fieldKey: a.key, value: a.value })),
      }),
    });
    setSaving(false);
    setMessage(res.ok ? L('Saved', 'تم الحفظ', 'נשמר') : L('Failed to save', 'فشل الحفظ', 'השמירה נכשלה'));
  };

  return (
    <div className="mx-auto w-full max-w-2xl min-w-0">
      <Link
        href={`/${locale}/admin/product-attributes`}
        className="mb-[21px] inline-flex min-h-11 items-center text-sm text-primary-500 hover:text-black"
      >
        {L('Back', 'رجوع', 'חזרה')}
      </Link>
      <h1 className="font-display text-2xl mb-[21px] sm:text-[34px]">{L('Edit attributes', 'تعديل الخصائص', 'עריכת מאפיינים')}</h1>

      {loading ? (
        <p>{L('Loading…', 'جاري التحميل…', 'טוען…')}</p>
      ) : attributes.length === 0 ? (
        <p className="text-primary-600">
          {L(
            'No template fields for this category. Create one in Attribute Templates.',
            'لا توجد حقول قالب لهذه الفئة. أنشئ قالباً في قوالب الخصائص.',
            'אין שדות תבנית לקטגוריה זו. צרו תבנית בתבניות מאפיינים.'
          )}
        </p>
      ) : (
        <div className="space-y-[21px] bg-white border border-primary-200 rounded-xl p-[21px]">
          {attributes.map((attr, index) => (
            <label key={attr.key} className="block space-y-[8px]">
              <span className="text-sm font-medium">{attr.label}</span>
              {fieldAsSelect(attr) ? (
                <select
                  className="w-full border border-primary-300 rounded-lg min-h-[44px] px-[13px]"
                  value={attr.value}
                  onChange={(e) => {
                    const next = [...attributes];
                    next[index].value = e.target.value;
                    setAttributes(next);
                  }}
                >
                  <option value="">—</option>
                  {fieldAsSelect(attr)!.map((opt) => (
                    <option key={opt} value={opt}>
                      {optionLabel(opt, pageLocale)}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  className="w-full border border-primary-300 rounded-lg min-h-[44px] px-[13px]"
                  value={attr.value}
                  onChange={(e) => {
                    const next = [...attributes];
                    next[index].value = e.target.value;
                    setAttributes(next);
                  }}
                  dir={pageLocale === 'en' ? 'ltr' : undefined}
                />
              )}
            </label>
          ))}

          <button
            type="button"
            disabled={saving}
            onClick={save}
            className="min-h-[44px] px-[21px] bg-black text-white rounded-lg disabled:opacity-50"
          >
            {saving ? L('Saving…', 'جاري الحفظ…', 'שומר…') : L('Save', 'حفظ', 'שמירה')}
          </button>
          {message && <p className="text-sm">{message}</p>}
        </div>
      )}
    </div>
  );
}