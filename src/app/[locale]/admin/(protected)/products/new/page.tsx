'use client'

import { useMemo, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Button, Input, Card, CardContent, CardHeader, CardTitle } from '@/components/admin/ui'
import Link from 'next/link'
import { filterFacets } from '@/config/store.config'
import { facetLabel, pickLocale } from '@/lib/admin-copy'

const GENDERS = ['men', 'women', 'kids', 'unisex'] as const

function genderLabel(value: string, locale: string) {
  return pickLocale(
    locale,
    value === 'men' ? 'Men' : value === 'women' ? 'Women' : value === 'kids' ? 'Kids' : 'Unisex',
    value === 'men' ? 'رجال' : value === 'women' ? 'نساء' : value === 'kids' ? 'أطفال' : 'للجنسين',
    value === 'men' ? 'גברים' : value === 'women' ? 'נשים' : value === 'kids' ? 'ילדים' : 'יוניסקס',
  )
}

function splitCsv(value: string): string[] {
  return Array.from(
    new Set(
      value
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean),
    ),
  )
}

export default function NewProductPage() {
  const { locale } = useParams<{ locale: string }>()
  const router = useRouter()
  const L = (en: string, ar: string, he: string) => pickLocale(locale, en, ar, he)
  const [nameEn, setNameEn] = useState('')
  const [nameAr, setNameAr] = useState('')
  const [nameHe, setNameHe] = useState('')
  const [price, setPrice] = useState('0')
  const [style, setStyle] = useState('casual')
  const [material, setMaterial] = useState('cotton')
  const [fit, setFit] = useState('regular')
  const [season, setSeason] = useState('all')
  const [gender, setGender] = useState('unisex')
  const [sizes, setSizes] = useState('S, M, L')
  const [color, setColor] = useState('Black')
  const [colorHex, setColorHex] = useState('#111111')
  const [openingStock, setOpeningStock] = useState('1')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const sizeList = useMemo(() => splitCsv(sizes), [sizes])
  const colorName = color.trim()
  const stockValue = Number(openingStock)
  const variantsReady =
    sizeList.length > 0 &&
    colorName.length > 0 &&
    Number.isInteger(stockValue) &&
    stockValue >= 0 &&
    /^#[0-9A-Fa-f]{6}$/.test(colorHex)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!variantsReady) {
      setError(
        L(
          'Add at least one size and a color before saving.',
          'أضف مقاساً واحداً ولوناً قبل الحفظ.',
          'הוסיפו לפחות מידה אחת וצבע לפני השמירה.',
        ),
      )
      return
    }
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nameEn,
          nameAr: nameAr || nameEn,
          nameHe: nameHe || nameEn,
          price: parseFloat(price) || 0,
          status: 'DRAFT',
          style,
          material,
          fit,
          season,
          gender,
          variants: sizeList.map((size) => ({
            size,
            color: colorName,
            colorHex,
            stock: stockValue,
          })),
        }),
      })
      const body = await res.json()
      if (!res.ok) throw new Error(body.error || L('Failed', 'فشل', 'נכשל'))
      router.push(`/${locale}/admin/products/${body.product.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : L('Failed', 'فشل', 'נכשל'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <Link href={`/${locale}/admin/products`} className="inline-flex min-h-11 items-center">
        <Button variant="outline" className="min-h-11">{L('Back', 'رجوع', 'חזרה')}</Button>
      </Link>
      <Card>
        <CardHeader>
          <CardTitle>{L('Add product', 'إضافة منتج', 'הוספת מוצר')}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-4">
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Input label={L('Name (English)', 'الاسم بالإنجليزية', 'שם באנגלית')} value={nameEn} onChange={(e) => setNameEn(e.target.value)} required />
            <Input label={L('Name (Arabic)', 'الاسم بالعربية', 'שם בערבית')} value={nameAr} onChange={(e) => setNameAr(e.target.value)} />
            <Input label={L('Name (Hebrew)', 'الاسم بالعبرية', 'שם בעברית')} value={nameHe} onChange={(e) => setNameHe(e.target.value)} />
            <Input label={L('Price', 'السعر', 'מחיר')} type="number" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} />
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
            <label className="block text-sm font-medium">
              {L('Gender', 'الجنس', 'מגדר')}
              <select className="mt-1 min-h-[44px] w-full rounded-lg border px-3" value={gender} onChange={(e) => setGender(e.target.value)}>
                {GENDERS.map((s) => <option key={s} value={s}>{genderLabel(s, locale)}</option>)}
              </select>
            </label>
            <Input
              label={L('Sizes (comma separated)', 'المقاسات (مفصولة بفاصلة)', 'מידות (מופרדות בפסיק)')}
              value={sizes}
              onChange={(e) => setSizes(e.target.value)}
              required
            />
            <Input
              label={L('Color', 'اللون', 'צבע')}
              value={color}
              onChange={(e) => setColor(e.target.value)}
              required
            />
            <Input
              label={L('Color hex', 'رمز اللون', 'קוד צבע')}
              value={colorHex}
              onChange={(e) => setColorHex(e.target.value)}
              required
            />
            <Input
              label={L('Opening stock per size', 'المخزون الافتتاحي لكل مقاس', 'מלאי פתיחה לכל מידה')}
              type="number"
              min={0}
              step={1}
              value={openingStock}
              onChange={(e) => setOpeningStock(e.target.value)}
              required
            />
            <p className="text-sm text-muted-foreground">
              {L(
                'Saving creates one sellable variant for each size and this color.',
                'الحفظ ينشئ صنفاً قابلاً للبيع لكل مقاس مع هذا اللون.',
                'השמירה יוצרת וריאנט למכירה לכל מידה עם הצבע הזה.',
              )}
            </p>
            <Button type="submit" isLoading={loading} disabled={!variantsReady}>
              {L('Create and add images', 'إنشاء وإضافة صور', 'יצירה והוספת תמונות')}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
