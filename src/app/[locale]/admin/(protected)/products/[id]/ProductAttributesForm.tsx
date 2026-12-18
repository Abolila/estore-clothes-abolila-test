'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Card, CardContent, CardHeader, CardTitle } from '@/components/admin/ui'
import { filterFacets } from '@/config/store.config'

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
      if (!res.ok) throw new Error(body.error || 'Save failed')
      setMessage('Saved')
      router.refresh()
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Save failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Attributes</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium">
            Price
            <input
              type="number"
              step="0.01"
              className="mt-1 min-h-[44px] w-full rounded-lg border px-3"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
          </label>
          <label className="block text-sm font-medium">
            Status
            <select
              className="mt-1 min-h-[44px] w-full rounded-lg border px-3"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="ACTIVE">ACTIVE</option>
              <option value="DRAFT">DRAFT</option>
              <option value="ARCHIVED">ARCHIVED</option>
            </select>
          </label>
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
          <label className="block text-sm font-medium sm:col-span-2">
            Gender
            <select className="mt-1 min-h-[44px] w-full rounded-lg border px-3" value={gender} onChange={(e) => setGender(e.target.value)}>
              {['men', 'women', 'kids', 'unisex'].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <div className="flex items-center gap-3 sm:col-span-2">
            <Button type="submit" isLoading={loading}>Save attributes</Button>
            {message && <span className="text-sm text-muted-foreground">{message}</span>}
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
