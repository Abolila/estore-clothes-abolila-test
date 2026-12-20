'use client'

import { useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Button, Input, Card, CardContent, CardHeader, CardTitle } from '@/components/admin/ui'
import Link from 'next/link'
import { filterFacets } from '@/config/store.config'

export default function NewProductPage() {
  const { locale } = useParams<{ locale: string }>()
  const router = useRouter()
  const [nameEn, setNameEn] = useState('')
  const [nameAr, setNameAr] = useState('')
  const [nameHe, setNameHe] = useState('')
  const [price, setPrice] = useState('0')
  const [style, setStyle] = useState('casual')
  const [material, setMaterial] = useState('cotton')
  const [fit, setFit] = useState('regular')
  const [season, setSeason] = useState('all')
  const [gender, setGender] = useState('unisex')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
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
        }),
      })
      const body = await res.json()
      if (!res.ok) throw new Error(body.error || 'Failed')
      router.push(`/${locale}/admin/products/${body.product.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <Link href={`/${locale}/admin/products`} className="inline-flex min-h-11 items-center">
        <Button variant="outline" className="min-h-11">Back</Button>
      </Link>
      <Card>
        <CardHeader>
          <CardTitle>Add product</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-4">
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Input label="Name (English)" value={nameEn} onChange={(e) => setNameEn(e.target.value)} required />
            <Input label="Name (Arabic)" value={nameAr} onChange={(e) => setNameAr(e.target.value)} />
            <Input label="Name (Hebrew)" value={nameHe} onChange={(e) => setNameHe(e.target.value)} />
            <Input label="Price" type="number" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} />
            <label className="block text-sm font-medium">
              Style
              <select className="mt-1 min-h-[44px] w-full rounded-lg border px-3" value={style} onChange={(e) => setStyle(e.target.value)}>
                {filterFacets.styles.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium">
              Material
              <select className="mt-1 min-h-[44px] w-full rounded-lg border px-3" value={material} onChange={(e) => setMaterial(e.target.value)}>
                {filterFacets.materials.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium">
              Fit
              <select className="mt-1 min-h-[44px] w-full rounded-lg border px-3" value={fit} onChange={(e) => setFit(e.target.value)}>
                {filterFacets.fits.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium">
              Season
              <select className="mt-1 min-h-[44px] w-full rounded-lg border px-3" value={season} onChange={(e) => setSeason(e.target.value)}>
                {filterFacets.seasons.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium">
              Gender
              <select className="mt-1 min-h-[44px] w-full rounded-lg border px-3" value={gender} onChange={(e) => setGender(e.target.value)}>
                {['men', 'women', 'kids', 'unisex'].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>
            <Button type="submit" isLoading={loading}>
              Create and add images
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
