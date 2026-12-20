'use client'

import { useEffect, useState } from 'react'
import { Button, Card, CardContent, CardHeader, CardTitle, Input } from '@/components/admin/ui'

type Company = {
  id: string
  nameAr: string
  nameEn: string
  nameHe: string
  fee: number
  isActive: boolean
  notes: string | null
  sortOrder: number
}

const emptyForm = {
  nameAr: '',
  nameEn: '',
  nameHe: '',
  fee: 0,
  isActive: true,
  notes: '',
}

export function DeliveryCompaniesPanel({ locale }: { locale: string }) {
  const L = (en: string, ar: string, he: string) => (locale === 'ar' ? ar : locale === 'he' ? he : en)
  const [companies, setCompanies] = useState<Company[]>([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  async function load() {
    setLoading(true)
    const res = await fetch('/api/delivery-companies')
    const data = await res.json()
    setCompanies(data.companies || [])
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  async function save() {
    setSaving(true)
    const url = editingId
      ? `/api/delivery-companies/${editingId}`
      : '/api/delivery-companies'
    const method = editingId ? 'PATCH' : 'POST'
    await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        fee: Number(form.fee),
        notes: form.notes || null,
      }),
    })
    setForm(emptyForm)
    setEditingId(null)
    setSaving(false)
    await load()
  }

  function startEdit(c: Company) {
    setEditingId(c.id)
    setForm({
      nameAr: c.nameAr,
      nameEn: c.nameEn,
      nameHe: c.nameHe,
      fee: c.fee,
      isActive: c.isActive,
      notes: c.notes || '',
    })
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>
            {editingId ? L('Edit delivery company', 'تعديل شركة التوصيل', 'עריכת חברת משלוח') : L('Add delivery company', 'إضافة شركة توصيل', 'הוספת חברת משלוח')}
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <Input
            label={L('Name (Arabic)', 'الاسم (عربي)', 'שם (ערבית)')}
            value={form.nameAr}
            onChange={(e) => setForm({ ...form, nameAr: e.target.value })}
          />
          <Input
            label={L('Name (English)', 'الاسم (إنجليزي)', 'שם (אנגלית)')}
            value={form.nameEn}
            onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
          />
          <Input
            label={L('Name (Hebrew)', 'الاسم (عبري)', 'שם (עברית)')}
            value={form.nameHe}
            onChange={(e) => setForm({ ...form, nameHe: e.target.value })}
          />
          <Input
            label={L('Fee per parcel', 'الرسوم لكل طرد', 'עמלה לחבילה')}
            type="number"
            min={0}
            step={0.01}
            value={form.fee}
            onChange={(e) => setForm({ ...form, fee: Number(e.target.value) })}
          />
          <Input
            label={L('Notes', 'ملاحظات', 'הערות')}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="md:col-span-2"
          />
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
            />
            {L('Active (available for assignment)', 'نشطة (متاحة للتعيين)', 'פעילה (זמינה לשיבוץ)')}
          </label>
          <div className="flex gap-2 md:col-span-2">
            <Button onClick={save} disabled={saving || !form.nameAr || !form.nameEn}>
              {editingId ? L('Update', 'تحديث', 'עדכון') : L('Create', 'إنشاء', 'יצירה')}
            </Button>
            {editingId && (
              <Button
                variant="outline"
                onClick={() => {
                  setEditingId(null)
                  setForm(emptyForm)
                }}
              >
                {L('Cancel', 'إلغاء', 'ביטול')}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{L('Companies', 'الشركات', 'חברות')}</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-muted-foreground">{L('Loading…', 'جاري التحميل…', 'טוען…')}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="py-2">{L('Name', 'الاسم', 'שם')}</th>
                    <th>{L('Fee', 'الرسوم', 'עמלה')}</th>
                    <th>{L('Active', 'نشطة', 'פעילה')}</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {companies.map((c) => (
                    <tr key={c.id} className="border-b">
                      <td className="py-2">
                        {locale === 'ar' ? c.nameAr : locale === 'he' ? c.nameHe : c.nameEn}
                      </td>
                      <td>{c.fee}</td>
                      <td>{c.isActive ? L('Yes', 'نعم', 'כן') : L('No', 'لا', 'לא')}</td>
                      <td>
                        <Button size="sm" variant="outline" onClick={() => startEdit(c)}>
                          {L('Edit', 'تعديل', 'עריכה')}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}