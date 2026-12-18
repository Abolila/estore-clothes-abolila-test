'use client'

import { useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Button, Input, Card, CardContent, CardHeader, CardTitle } from '@/components/admin/ui'
import Link from 'next/link'

export default function NewProductPage() {
  const { locale } = useParams<{ locale: string }>()
  const router = useRouter()
  const [nameEn, setNameEn] = useState('')
  const [nameAr, setNameAr] = useState('')
  const [price, setPrice] = useState('0')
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
          nameHe: nameEn,
          price: parseFloat(price) || 0,
          status: 'DRAFT',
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
      <Link href={`/${locale}/admin/products`}>
        <Button variant="outline">Back</Button>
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
            <Input label="Price" type="number" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} />
            <Button type="submit" isLoading={loading}>
              Create and add images
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}