'use client'

import { useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Button, Card, CardContent, CardHeader, CardTitle } from '@/components/admin/ui'
import { filterFacets } from '@/config/store.config'
import { facetLabel, pickLocale, productStatusLabel } from '@/lib/admin-copy'

function genderLabel(value: string, locale: string) {
  return pickLocale(
    locale,
    value === 'men' ? 'Men' : value === 'women' ? 'Women' : value === 'kids' ? 'Kids' : 'Unisex',
    value === 'men' ? 'رجال' : value === 'women' ? 'نساء' : value === 'kids' ? 'أطفال' : 'للجنسين',
    value === 'men' ? 'גברים' : value === 'women' ? 'נשים' : value === 'kids' ? 'ילדים' : 'יוניסקס',
  )
}

type Props = {
  productId: string
  initial: {
    style?: string
    material?: string
    fit?: string
    season?: string
    gender?: string | null
    price: number
    status: string
  }
}

export function ProductAttributesForm({ productId, initial }: Props) {
  const router = useRouter()
  const { locale } = useParams<{ locale: string }>()
  const L = (en: string, ar: string, he: string) => pickLocale(locale, en, ar, he)
  const [style, setStyle] = useState(initial.style || 'casual')
  const [material, setMaterial] = useState(initial.material || 'cotton')
  const [fit, setFit] = useState(initial.fit || 'regular')
  const [season, setSeason] = useState(initial.season || 'all')
  const [gender, setGender] = useState(initial.gender || 'unisex')
  const [price, setPrice] = useState(String(initial.price))
  const [status, setStatus] = useState(initial.status)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')
    try {
      const res = await fetch(`/api/products/${productId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          price: Number(price),
          status,
          gender,
          style,
          material,
          fit,
          season,
        }),
      })
      const body = await res.json()
      if (!res.ok) throw new Error(body.error || L('Save failed', 'فشل الحفظ', 'השמירה נכשלה'))
      setMessage(L('Saved', 'تم الحفظ', 'נשמר'))
      router.refresh()
    } catch (err) {
      setMessage(err instanceof Error ? err.message : L('Save failed', 'فشل الحفظ', 'השמירה נכשלה'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{L('Attributes', 'الخصائص', 'מאפיינים')}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium">
            {L('Price', 'السعر', 'מחיר')}
            <input
              type="number"
              step="0.01"
              className="mt-1 min-h-[44px] w-full rounded-lg border px-3"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
          </label>
          <label className="block text-sm font-medium">
            {L('Status', 'الحالة', 'סטטוס')}
            <select
              className="mt-1 min-h-[44px] w-full rounded-lg border px-3"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="ACTIVE">{productStatusLabel('ACTIVE', locale)}</option>
              <option value="DRAFT">{productStatusLabel('DRAFT', locale)}</option>
              <option value="ARCHIVED">{productStatusLabel('ARCHIVED', locale)}</option>
            </select>
          </label>
          <label className="block text-sm font-medium">
            {L('Style', 'الستايل', 'סגנון')}
            <select className="mt-1 min-h-[44px] w-full rounded-lg border px-3" value={style} onChange={(e) => setStyle(e.target.value)}>
              {filterFacets.styles.map((s) => <option key={s} value={s}>{facetLabel(s, locale)}</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium">
            {L('Material', 'الخامة', 'חומר')}
            <select className="mt-1 min-h-[44px] w-full rounded-lg border px-3" value={material} onChange={(e) => setMaterial(e.target.value)}>
              {filterFacets.materials.map((s) => <option key={s} value={s}>{facetLabel(s, locale)}</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium">
            {L('Fit', 'القصة', 'גזרה')}
            <select className="mt-1 min-h-[44px] w-full rounded-lg border px-3" value={fit} onChange={(e) => setFit(e.target.value)}>
              {filterFacets.fits.map((s) => <option key={s} value={s}>{facetLabel(s, locale)}</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium">
            {L('Season', 'الموسم', 'עונה')}
            <select className="mt-1 min-h-[44px] w-full rounded-lg border px-3" value={season} onChange={(e) => setSeason(e.target.value)}>
              {filterFacets.seasons.map((s) => <option key={s} value={s}>{facetLabel(s, locale)}</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium sm:col-span-2">
            {L('Gender', 'الجنس', 'מגדר')}
            <select className="mt-1 min-h-[44px] w-full rounded-lg border px-3" value={gender} onChange={(e) => setGender(e.target.value)}>
              {['men', 'women', 'kids', 'unisex'].map((s) => <option key={s} value={s}>{genderLabel(s, locale)}</option>)}
            </select>
          </label>
          <div className="flex items-center gap-3 sm:col-span-2">
            <Button type="submit" isLoading={loading}>{L('Save attributes', 'حفظ الخصائص', 'שמירת מאפיינים')}</Button>
            {message && <span className="text-sm text-muted-foreground">{message}</span>}
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
