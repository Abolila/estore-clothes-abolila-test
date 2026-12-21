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

  const region = (c: Customer) =>
    [c.city, c.zone].filter(Boolean).map((part) => placeLabel(part, locale)).join(' · ') || '—'

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{copy.customers}</h1>
      <Input placeholder={copy.searchNamePhone} value={q} onChange={(e) => setQ(e.target.value)} className="w-full max-w-sm" />
      {error && <p role="alert" className="text-destructive">{error}</p>}

      <div className="space-y-3 md:hidden">
        {rows.map((c) => (
          <Card key={c.phone}>
            <CardContent className="space-y-2 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium break-words">{c.name ?? '—'}</p>
                {c.registered ? <Badge variant="secondary">{copy.registered}</Badge> : <Badge variant="outline">{copy.guest}</Badge>}
              </div>
              <p dir="ltr" className="text-start text-sm">{c.phone}</p>
              <p className="text-sm text-muted-foreground">{region(c)}</p>
              <dl className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <dt className="text-muted-foreground">{copy.orders}</dt>
                  <dd className="font-medium">{c.orders}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">{copy.spent}</dt>
                  <dd className="font-medium">{formatPrice(c.spent, locale)}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-muted-foreground">{copy.lastOrder}</dt>
                  <dd>{new Date(c.lastOrderAt).toLocaleDateString(locale)}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        ))}
        {rows.length === 0 && !error && (
          <p className="rounded-lg border p-6 text-center text-muted-foreground">{copy.noCustomers}</p>
        )}
      </div>

      <Card className="hidden md:block"><CardContent className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead><tr className="border-b text-muted-foreground"><th className="p-3 text-start">{copy.customer}</th><th className="text-start">{copy.phone}</th><th className="text-start">{copy.region}</th><th className="text-start">{copy.orders}</th><th className="text-start">{copy.spent}</th><th className="text-start">{copy.lastOrder}</th></tr></thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.phone} className="border-b">
                <td className="p-3">{c.name ?? '—'} {c.registered ? <Badge variant="secondary">{copy.registered}</Badge> : <Badge variant="outline">{copy.guest}</Badge>}</td>
                <td dir="ltr" className="text-start">{c.phone}</td>
                <td>{region(c)}</td>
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
