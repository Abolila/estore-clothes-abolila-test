'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Badge, Card, CardContent, Input } from '@/components/admin/ui'
import { formatPrice } from '@/lib/utils'
import { adminCopy, placeLabel } from '@/lib/admin-copy'

type Customer = { phone: string; name: string | null; registered: boolean; orders: number; spent: number; lastOrderAt: string; city: string | null; zone: string | null }

export function CustomersClient({ locale }: { locale: string }) {
  const copy = adminCopy(locale)
  const searchParams = useSearchParams()
  const [q, setQ] = useState(searchParams.get('q') ?? '')
  const [rows, setRows] = useState<Customer[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    const t = setTimeout(async () => {
      const res = await fetch(`/api/admin/customers?q=${encodeURIComponent(q)}`)
      if (!res.ok) { setError(copy.noCustomers); return }
      setError(''); setRows((await res.json()).customers)
    }, 250)
    return () => clearTimeout(t)
  }, [q, copy.noCustomers])

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{copy.customers}</h1>
      <Input placeholder={copy.searchNamePhone} value={q} onChange={(e) => setQ(e.target.value)} className="max-w-sm" />
      {error && <p role="alert" className="text-destructive">{error}</p>}
      <Card><CardContent className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead><tr className="border-b text-muted-foreground"><th className="p-3 text-start">{copy.customer}</th><th className="text-start">{copy.phone}</th><th className="text-start">{copy.region}</th><th className="text-start">{copy.orders}</th><th className="text-start">{copy.spent}</th><th className="text-start">{copy.lastOrder}</th></tr></thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.phone} className="border-b">
                <td className="p-3">{c.name ?? '—'} {c.registered ? <Badge variant="secondary">{copy.registered}</Badge> : <Badge variant="outline">{copy.guest}</Badge>}</td>
                <td dir="ltr" className="text-start">{c.phone}</td>
                <td>{[c.city, c.zone].filter(Boolean).map((part) => placeLabel(part, locale)).join(' · ') || '—'}</td>
                <td>{c.orders}</td><td>{formatPrice(c.spent, locale)}</td>
                <td>{new Date(c.lastOrderAt).toLocaleDateString(locale)}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">{copy.noCustomers}</td></tr>}
          </tbody>
        </table>
      </CardContent></Card>
    </div>
  )
}
