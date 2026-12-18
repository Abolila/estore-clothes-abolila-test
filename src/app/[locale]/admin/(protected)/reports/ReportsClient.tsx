'use client'

import { useCallback, useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, Select, Badge } from '@/components/admin/ui'
import { formatPrice } from '@/lib/utils'

type Report = {
  days: number
  totals: { orders: number; revenue: number; averageOrder: number; discounts: number; shipping: number; tax: number; cashAwaiting: { amount: number; orders: number } }
  byStatus: { status: string; orders: number; total: number }[]
  daily: { date: string; revenue: number; orders: number }[]
  byZone: { zone: string; revenue: number; orders: number }[]
  topProducts: { slug: string; name: string; qty: number; revenue: number }[]
}

export function ReportsClient({ locale }: { locale: string }) {
  const [days, setDays] = useState('30')
  const [data, setData] = useState<Report | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setError('')
    const res = await fetch(`/api/admin/reports?days=${days}`)
    if (!res.ok) { setError('Could not load report'); return }
    setData(await res.json())
  }, [days])
  useEffect(() => { const t = setTimeout(load, 0); return () => clearTimeout(t) }, [load])

  const max = Math.max(1, ...(data?.daily.map((d) => d.revenue) ?? [1]))
  const kpi = (label: string, value: string) => (
    <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">{label}</p><p className="mt-1 text-2xl font-bold">{value}</p></CardContent></Card>
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Reports</h1>
        <Select value={days} onChange={(e) => setDays(e.target.value)} className="w-40"
          options={[{ value: '7', label: 'Last 7 days' }, { value: '30', label: 'Last 30 days' }, { value: '90', label: 'Last 90 days' }, { value: '365', label: 'Last 12 months' }]} />
      </div>
      {error && <p role="alert" className="text-destructive">{error}</p>}
      {!data && !error && <p className="text-muted-foreground">Loading…</p>}
      {data && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {kpi('Orders', String(data.totals.orders))}
            {kpi('Revenue', formatPrice(data.totals.revenue, locale))}
            {kpi('Average order', formatPrice(data.totals.averageOrder, locale))}
            {kpi('Cash awaiting from couriers', `${formatPrice(data.totals.cashAwaiting.amount, locale)} (${data.totals.cashAwaiting.orders})`)}
            {kpi('Discounts given', formatPrice(data.totals.discounts, locale))}
            {kpi('Shipping charged', formatPrice(data.totals.shipping, locale))}
            {kpi('Tax collected', formatPrice(data.totals.tax, locale))}
          </div>

          <Card>
            <CardHeader><CardTitle>Revenue per day</CardTitle></CardHeader>
            <CardContent>
              {data.daily.length === 0 ? <p className="text-muted-foreground">No orders in this period.</p> : (
                <div className="flex h-40 items-end gap-1" role="img" aria-label="Daily revenue bar chart">
                  {data.daily.map((d) => (
                    <div key={d.date} className="group relative flex-1" title={`${d.date}: ${formatPrice(d.revenue, locale)} (${d.orders} orders)`}>
                      <div className="w-full rounded-t bg-primary" style={{ height: `${Math.max(3, (d.revenue / max) * 100)}%` }} />
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>Orders by status</CardTitle></CardHeader>
              <CardContent>
                <table className="w-full text-sm"><tbody>
                  {data.byStatus.map((s) => (
                    <tr key={s.status} className="border-b"><td className="py-2"><Badge variant="outline">{s.status}</Badge></td><td>{s.orders}</td><td className="text-end">{formatPrice(s.total, locale)}</td></tr>
                  ))}
                </tbody></table>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Sales by region</CardTitle></CardHeader>
              <CardContent>
                <table className="w-full text-sm"><tbody>
                  {data.byZone.map((z) => (
                    <tr key={z.zone} className="border-b"><td className="py-2">{z.zone}</td><td>{z.orders}</td><td className="text-end">{formatPrice(z.revenue, locale)}</td></tr>
                  ))}
                </tbody></table>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader><CardTitle>Top products</CardTitle></CardHeader>
            <CardContent>
              <table className="w-full text-sm">
                <thead><tr className="border-b text-start text-muted-foreground"><th className="py-2 text-start">Product</th><th className="text-start">Units</th><th className="text-end">Revenue</th></tr></thead>
                <tbody>
                  {data.topProducts.map((p) => (
                    <tr key={p.slug} className="border-b"><td className="py-2">{p.name}</td><td>{p.qty}</td><td className="text-end">{formatPrice(p.revenue, locale)}</td></tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
