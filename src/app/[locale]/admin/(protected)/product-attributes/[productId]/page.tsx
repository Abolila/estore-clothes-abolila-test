'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';

interface AttributeField {
  key: string;
  label: string;
  type: string;
  options: string[] | null;
  value: string;
}

export default function EditProductAttributesPage() {
  const { locale, productId } = useParams();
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
    setMessage(res.ok ? 'Saved' : 'Failed to save');
  };

  return (
    <div className="mx-auto w-full max-w-2xl min-w-0">
      <Link
        href={`/${locale}/admin/product-attributes`}
        className="mb-[21px] inline-flex min-h-11 items-center text-sm text-primary-500 hover:text-black"
      >
        ← Back
      </Link>
      <h1 className="font-display text-2xl mb-[21px] sm:text-[34px]">Edit attributes</h1>

      {loading ? (
        <p>Loading…</p>
      ) : attributes.length === 0 ? (
        <p className="text-primary-600">
          No template fields for this category. Create one in Attribute Templates.
        </p>
      ) : (
        <div className="space-y-[21px] bg-white border border-primary-200 rounded-xl p-[21px]">
          {attributes.map((attr, index) => (
            <label key={attr.key} className="block space-y-[8px]">
              <span className="text-sm font-medium">{attr.label}</span>
              {attr.type === 'select' && attr.options?.length ? (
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
                  {attr.options.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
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
            {saving ? 'Saving…' : 'Save'}
          </button>
          {message && <p className="text-sm">{message}</p>}
        </div>
      )}
    </div>
  );
}