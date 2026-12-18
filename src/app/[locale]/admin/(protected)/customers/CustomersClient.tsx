'use client'

import { useEffect, useState } from 'react'
import { Badge, Card, CardContent, Input } from '@/components/admin/ui'
import { formatPrice } from '@/lib/utils'

type Customer = { phone: string; name: string | null; registered: boolean; orders: number; spent: number; lastOrderAt: string; city: string | null; zone: string | null }

export function CustomersClient({ locale }: { locale: string }) {
  const [q, setQ] = useState('')
  const [rows, setRows] = useState<Customer[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    const t = setTimeout(async () => {
      const res = await fetch(`/api/admin/customers?q=${encodeURIComponent(q)}`)
      if (!res.ok) { setError('Could not load customers'); return }
      setError(''); setRows((await res.json()).customers)
    }, 250)
    return () => clearTimeout(t)
  }, [q])

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Customers</h1>
      <Input placeholder="Search name or phone" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-sm" />
      {error && <p role="alert" className="text-destructive">{error}</p>}
      <Card><CardContent className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead><tr className="border-b text-muted-foreground"><th className="p-3 text-start">Customer</th><th className="text-start">Phone</th><th className="text-start">Region</th><th className="text-start">Orders</th><th className="text-start">Spent</th><th className="text-start">Last order</th></tr></thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.phone} className="border-b">
                <td className="p-3">{c.name ?? '—'} {c.registered ? <Badge variant="secondary">Registered</Badge> : <Badge variant="outline">Guest</Badge>}</td>
                <td dir="ltr" className="text-start">{c.phone}</td>
                <td>{[c.city, c.zone].filter(Boolean).join(' · ') || '—'}</td>
                <td>{c.orders}</td><td>{formatPrice(c.spent, locale)}</td>
                <td>{new Date(c.lastOrderAt).toLocaleDateString(locale)}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">No customers yet.</td></tr>}
          </tbody>
        </table>
      </CardContent></Card>
    </div>
  )
}
