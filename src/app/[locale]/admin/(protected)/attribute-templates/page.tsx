'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { PlusIcon, TrashIcon } from '@heroicons/react/24/outline';
import { cn } from '@/lib/utils';

interface FieldRow {
  key: string;
  type: string;
  options: string;
  sortOrder: number;
  labelEn: string;
  labelAr: string;
  labelHe: string;
}

interface Template {
  id: string;
  slug: string;
  name: string;
  categorySlug: string | null;
  fields: {
    id: string;
    key: string;
    type: string;
    options: string | null;
    sortOrder: number;
    translations: { locale: string; label: string }[];
  }[];
}

const CATEGORIES = ['', 'men', 'women', 'kids', 'shoes', 'accessories'];

const emptyField = (): FieldRow => ({
  key: '',
  type: 'text',
  options: '',
  sortOrder: 0,
  labelEn: '',
  labelAr: '',
  labelHe: '',
});

export default function AttributeTemplatesAdminPage() {
  const { locale } = useParams();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [categorySlug, setCategorySlug] = useState('');
  const [fields, setFields] = useState<FieldRow[]>([emptyField()]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch('/api/attribute-templates');
    const data = await res.json();
    setTemplates(data.templates || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const selectTemplate = (t: Template) => {
    setSelectedId(t.id);
    setName(t.name);
    setSlug(t.slug);
    setCategorySlug(t.categorySlug || '');
    setFields(
      t.fields.length
        ? t.fields.map((f) => ({
            key: f.key,
            type: f.type,
            options: f.options || '',
            sortOrder: f.sortOrder,
            labelEn: f.translations.find((tr) => tr.locale === 'en')?.label || f.key,
            labelAr: f.translations.find((tr) => tr.locale === 'ar')?.label || '',
            labelHe: f.translations.find((tr) => tr.locale === 'he')?.label || '',
          }))
        : [emptyField()]
    );
  };

  const resetNew = () => {
    setSelectedId(null);
    setName('');
    setSlug('');
    setCategorySlug('');
    setFields([emptyField()]);
  };

  const save = async () => {
    setSaving(true);
    setMessage(null);
    const payload = {
      name,
      categorySlug: categorySlug || null,
      fields: fields
        .filter((f) => f.key.trim())
        .map((f, i) => ({
          key: f.key.trim(),
          type: f.type,
          options: f.options.trim() || null,
          sortOrder: f.sortOrder || i,
          labels: {
            en: f.labelEn || f.key,
            ar: f.labelAr || f.labelEn || f.key,
            he: f.labelHe || f.labelEn || f.key,
          },
        })),
    };

    try {
      if (selectedId) {
        await fetch(`/api/attribute-templates/${selectedId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } else {
        if (!slug.trim()) {
          setMessage('Slug required for new template');
          setSaving(false);
          return;
        }
        await fetch('/api/attribute-templates', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...payload, slug: slug.trim() }),
        });
      }
      setMessage('Saved');
      resetNew();
      await load();
    } catch {
      setMessage('Save failed');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    if (!confirm('Delete this template?')) return;
    await fetch(`/api/attribute-templates/${id}`, { method: 'DELETE' });
    await load();
    if (selectedId === id) resetNew();
  };

  return (
    <div className="mx-auto w-full max-w-6xl min-w-0 px-0 py-2">
      <div className="mb-[21px] flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl sm:text-[34px]">Attribute Templates</h1>
        <button
          type="button"
          onClick={resetNew}
          className="flex items-center gap-[8px] min-h-[44px] px-[13px] border border-black rounded-lg hover:bg-black hover:text-white transition-colors"
        >
          <PlusIcon className="w-5 h-5" />
          New template
        </button>
      </div>

      <div className="grid lg:grid-cols-[280px_1fr] gap-[34px]">
        <aside className="space-y-[8px]">
          {loading ? (
            <p className="text-primary-500">Loading…</p>
          ) : (
            templates.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => selectTemplate(t)}
                className={cn(
                  'w-full text-start p-[13px] rounded-lg border transition-colors',
                  selectedId === t.id
                    ? 'border-black bg-white'
                    : 'border-primary-200 hover:border-primary-400'
                )}
              >
                <p className="font-medium">{t.name}</p>
                <p className="text-xs text-primary-500">{t.categorySlug || 'all categories'}</p>
              </button>
            ))
          )}
        </aside>

        <div className="bg-white border border-primary-200 rounded-xl p-[21px] space-y-[21px]">
          <div className="grid md:grid-cols-2 gap-[13px]">
            <label className="block space-y-[8px]">
              <span className="text-sm text-primary-600">Name</span>
              <input
                className="w-full border border-primary-300 rounded-lg px-[13px] min-h-[44px]"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label className="block space-y-[8px]">
              <span className="text-sm text-primary-600">Category (optional)</span>
              <select
                className="w-full border border-primary-300 rounded-lg px-[13px] min-h-[44px]"
                value={categorySlug}
                onChange={(e) => setCategorySlug(e.target.value)}
              >
                {CATEGORIES.map((c) => (
                  <option key={c || 'all'} value={c}>
                    {c || 'All categories'}
                  </option>
                ))}
              </select>
            </label>
            {!selectedId && (
              <label className="block space-y-[8px] md:col-span-2">
                <span className="text-sm text-primary-600">Slug</span>
                <input
                  className="w-full border border-primary-300 rounded-lg px-[13px] min-h-[44px]"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                />
              </label>
            )}
          </div>

          <div className="space-y-[13px]">
            <h2 className="font-medium">Fields</h2>
            {fields.map((field, index) => (
              <div
                key={index}
                className="grid md:grid-cols-6 gap-[8px] items-end border border-primary-100 rounded-lg p-[13px]"
              >
                <input
                  placeholder="key"
                  className="w-full min-w-0 border border-primary-300 rounded-lg px-[8px] min-h-[44px] md:col-span-1"
                  value={field.key}
                  onChange={(e) => {
                    const next = [...fields];
                    next[index].key = e.target.value;
                    setFields(next);
                  }}
                />
                <select
                  className="w-full min-w-0 border border-primary-300 rounded-lg px-[8px] min-h-[44px]"
                  value={field.type}
                  onChange={(e) => {
                    const next = [...fields];
                    next[index].type = e.target.value;
                    setFields(next);
                  }}
                >
                  <option value="text">text</option>
                  <option value="number">number</option>
                  <option value="select">select</option>
                </select>
                <input
                  placeholder="options JSON"
                  className="w-full min-w-0 border border-primary-300 rounded-lg px-[8px] min-h-[44px] md:col-span-2"
                  value={field.options}
                  onChange={(e) => {
                    const next = [...fields];
                    next[index].options = e.target.value;
                    setFields(next);
                  }}
                />
                <input
                  placeholder="EN label"
                  className="w-full min-w-0 border border-primary-300 rounded-lg px-[8px] min-h-[44px]"
                  value={field.labelEn}
                  onChange={(e) => {
                    const next = [...fields];
                    next[index].labelEn = e.target.value;
                    setFields(next);
                  }}
                />
                <input
                  placeholder="AR label"
                  className="w-full min-w-0 border border-primary-300 rounded-lg px-[8px] min-h-[44px]"
                  value={field.labelAr}
                  onChange={(e) => {
                    const next = [...fields];
                    next[index].labelAr = e.target.value;
                    setFields(next);
                  }}
                />
              </div>
            ))}
            <button
              type="button"
              onClick={() => setFields([...fields, emptyField()])}
              className="inline-flex min-h-11 items-center text-sm underline"
            >
              Add field
            </button>
          </div>

          <div className="flex flex-wrap gap-[13px] items-center">
            <button
              type="button"
              disabled={saving}
              onClick={save}
              className="min-h-[44px] px-[21px] bg-black text-white rounded-lg disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Save template'}
            </button>
            {selectedId && (
              <button
                type="button"
                onClick={() => remove(selectedId)}
                className="min-h-[44px] px-[13px] border border-red-500 text-red-600 rounded-lg flex items-center gap-[8px]"
              >
                <TrashIcon className="w-4 h-4" />
                Delete
              </button>
            )}
            {message && <span className="text-sm text-primary-600">{message}</span>}
            <a href={`/${locale}/admin/product-attributes`} className="ms-auto text-sm link-underline">
              Edit product values →
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}