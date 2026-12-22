'use client'

import { useEffect, useState } from 'react'
import { Button, Card, CardContent, CardHeader, CardTitle, Input } from '@/components/admin/ui'
import { HomepageCampaignEditor } from './HomepageCampaignEditor'

type Campaign = {
  id: string
  slug: string
  nameAr: string
  nameEn: string
  nameHe: string
  kind: string
  discountType: string
  discountValue: number
  minItemCount: number | null
  minOrderAmount: number | null
  stackGroup: string
  stackable: boolean
  priority: number
  isActive: boolean
  startsAt: string | null
  endsAt: string | null
}

type MatrixRule = {
  id: string
  sourceGroup: string
  targetGroup: string
  allowStack: boolean
}

const emptyCampaign = {
  slug: '',
  nameAr: '',
  nameEn: '',
  nameHe: '',
  kind: 'GENERAL',
  discountType: 'PERCENTAGE',
  discountValue: 5,
  minItemCount: '',
  minOrderAmount: '',
  stackGroup: 'campaign',
  stackable: true,
  priority: 0,
  isActive: false,
}

export function MarketingCampaignsPanel({ locale }: { locale: string }) {
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [rules, setRules] = useState<MatrixRule[]>([])
  const [form, setForm] = useState(emptyCampaign)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  async function load() {
    setLoading(true)
    const [cRes, mRes] = await Promise.all([
      fetch('/api/admin/campaigns'),
      fetch('/api/admin/discount-matrix'),
    ])
    const cData = await cRes.json()
    const mData = await mRes.json()
    setCampaigns(cData.campaigns ?? [])
    setRules(mData.rules ?? [])
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  async function createCampaign() {
    setSaving(true)
    await fetch('/api/admin/campaigns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        minItemCount: form.minItemCount ? Number(form.minItemCount) : null,
        minOrderAmount: form.minOrderAmount ? Number(form.minOrderAmount) : null,
        discountValue: Number(form.discountValue),
      }),
    })
    setForm(emptyCampaign)
    setSaving(false)
    await load()
  }

  async function toggleCampaign(c: Campaign) {
    await fetch(`/api/admin/campaigns/${c.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !c.isActive }),
    })
    await load()
  }

  async function saveMatrix() {
    setSaving(true)
    await fetch('/api/admin/discount-matrix', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        rules: rules.map((r) => ({ id: r.id, allowStack: r.allowStack })),
      }),
    })
    setSaving(false)
    await load()
  }

  const title =
    locale === 'ar' ? 'أبوليلى — الحملات' : locale === 'he' ? 'אבוליילי — קמפיינים' : 'AboLila — Campaigns'

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="text-muted-foreground">
          {locale === 'ar'
            ? 'حملات الطلبات الكبيرة، خصومات متعددة، ومصفوفة التكديس. الدفع عند الاستلام فقط.'
            : locale === 'he'
              ? 'הזמנות בכמות, הנחות מרובות ומטריצת שילוב. תשלום במזומן בעת המסירה בלבד.'
              : 'Bulk campaigns, stacked discounts, and matrix rules. Cash on delivery only.'}
        </p>
      </div>

      <HomepageCampaignEditor locale={locale} />

      <Card>
        <CardHeader>
          <CardTitle>
            {locale === 'ar' ? 'حملة جديدة' : locale === 'he' ? 'קמפיין חדש' : 'New campaign'}
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <Input label={locale === 'ar' ? 'المعرّف' : locale === 'he' ? 'מזהה' : 'Slug'} value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
          <Input label={locale === 'ar' ? 'الاسم بالإنجليزية' : locale === 'he' ? 'שם באנגלית' : 'English name'} value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} />
          <Input label={locale === 'ar' ? 'الاسم بالعربية' : locale === 'he' ? 'שם בערבית' : 'Arabic name'} value={form.nameAr} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} />
          <Input label={locale === 'ar' ? 'الاسم بالعبرية' : locale === 'he' ? 'שם בעברית' : 'Hebrew name'} value={form.nameHe} onChange={(e) => setForm({ ...form, nameHe: e.target.value })} />
          <Input
            label={locale === 'ar' ? 'النوع' : locale === 'he' ? 'סוג' : 'Kind'}
            value={form.kind}
            onChange={(e) => setForm({ ...form, kind: e.target.value })}
          />
          <Input
            label={locale === 'ar' ? 'نوع الخصم' : locale === 'he' ? 'סוג הנחה' : 'Discount type'}
            value={form.discountType}
            onChange={(e) => setForm({ ...form, discountType: e.target.value })}
          />
          <Input
            label={locale === 'ar' ? 'قيمة الخصم' : locale === 'he' ? 'ערך ההנחה' : 'Discount value'}
            type="number"
            value={form.discountValue}
            onChange={(e) => setForm({ ...form, discountValue: Number(e.target.value) })}
          />
          <Input
            label={locale === 'ar' ? 'الحد الأدنى لعدد القطع' : locale === 'he' ? 'מינימום פריטים' : 'Minimum item count'}
            value={form.minItemCount}
            onChange={(e) => setForm({ ...form, minItemCount: e.target.value })}
          />
          <Input
            label={locale === 'ar' ? 'الحد الأدنى لقيمة الطلب (₪)' : locale === 'he' ? 'מינימום סכום הזמנה (₪)' : 'Minimum order amount (₪)'}
            value={form.minOrderAmount}
            onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })}
          />
          <p className="text-sm text-muted-foreground md:col-span-2">
            {locale === 'ar'
              ? 'اترك تواريخ البداية/النهاية فارغة حتى تحددها في لوحة التعديل لاحقاً.'
              : locale === 'he'
                ? 'השאירו תאריכי התחלה וסיום ריקים עד שתגדירו אותם בעריכה.'
                : 'Leave start/end dates empty until you set them when editing (no invented dates).'}
          </p>
          <Button onClick={createCampaign} disabled={saving || !form.slug || !form.nameEn}>
            {locale === 'ar' ? 'إنشاء' : locale === 'he' ? 'צור' : 'Create'}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{locale === 'ar' ? 'الحملات' : locale === 'he' ? 'קמפיינים' : 'Campaigns'}</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p>…</p>
          ) : campaigns.length === 0 ? (
            <p className="text-muted-foreground">{locale === 'ar' ? 'لا حملات بعد.' : locale === 'he' ? 'עדיין אין קמפיינים.' : 'No campaigns yet.'}</p>
          ) : (
            <ul className="space-y-3">
              {campaigns.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded border p-3">
                  <span className="font-medium">
                    {locale === 'ar' ? c.nameAr : locale === 'he' ? c.nameHe : c.nameEn}{' '}
                    <span className="text-sm text-muted-foreground">({c.kind})</span>
                  </span>
                  <Button variant="outline" size="sm" onClick={() => toggleCampaign(c)}>
                    {c.isActive
                      ? locale === 'ar' ? 'نشطة' : locale === 'he' ? 'פעיל' : 'Active'
                      : locale === 'ar' ? 'غير نشطة' : locale === 'he' ? 'לא פעיל' : 'Inactive'}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            {locale === 'ar' ? 'مصفوفة الخصومات' : locale === 'he' ? 'מטריצת הנחות' : 'Discount stack matrix'}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-start">
                <th className="p-2">{locale === 'ar' ? 'المصدر' : locale === 'he' ? 'מקור' : 'Source'}</th>
                <th className="p-2">{locale === 'ar' ? 'الهدف' : locale === 'he' ? 'יעד' : 'Target'}</th>
                <th className="p-2">{locale === 'ar' ? 'السماح بالتكديس' : locale === 'he' ? 'אפשר שילוב' : 'Allow stack'}</th>
              </tr>
            </thead>
            <tbody>
              {rules.map((r) => (
                <tr key={r.id} className="border-b">
                  <td className="p-2">{r.sourceGroup}</td>
                  <td className="p-2">{r.targetGroup}</td>
                  <td className="p-2">
                    <label className="inline-flex min-h-11 min-w-11 items-center justify-center">
                    <input
                      type="checkbox"
                      checked={r.allowStack}
                      onChange={(e) =>
                        setRules((prev) =>
                          prev.map((x) => (x.id === r.id ? { ...x, allowStack: e.target.checked } : x)),
                        )
                      }
                      aria-label={locale === 'ar' ? 'السماح بالتكديس' : locale === 'he' ? 'אפשר שילוב' : 'Allow stack'}
                    />
                    </label>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
          <Button onClick={saveMatrix} disabled={saving}>
            {locale === 'ar' ? 'حفظ المصفوفة' : locale === 'he' ? 'שמירת המטריצה' : 'Save matrix'}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}