'use client'

import { useCallback, useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, Select, Badge } from '@/components/admin/ui'
import { formatPrice } from '@/lib/utils'
import { adminCopy, orderStatusLabel, placeLabel } from '@/lib/admin-copy'

type Report = {
  days: number
  totals: { orders: number; revenue: number; averageOrder: number; discounts: number; shipping: number; tax: number; cashAwaiting: { amount: number; orders: number } }
  byStatus: { status: string; orders: number; total: number }[]
  daily: { date: string; revenue: number; orders: number }[]
  byZone: { zone: string; revenue: number; orders: number }[]
  topProducts: { slug: string; name: string; qty: number; revenue: number }[]
}

export function ReportsClient({ locale }: { locale: string }) {
  const copy = adminCopy(locale)
  const [days, setDays] = useState('30')
  const [data, setData] = useState<Report | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setError('')
    const res = await fetch(`/api/admin/reports?days=${days}&locale=${encodeURIComponent(locale)}`)
    if (!res.ok) { setError(copy.reports); return }
    setData(await res.json())
  }, [days, locale])
  useEffect(() => { const t = setTimeout(load, 0); return () => clearTimeout(t) }, [load])

  const series = (() => {
    if (!data) return []
    const byDate = new Map(data.daily.map((d) => [d.date, d]))
    const out: { date: string; revenue: number; orders: number }[] = []
    for (let i = data.days - 1; i >= 0; i--) {
      const date = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10)
      out.push(byDate.get(date) ?? { date, revenue: 0, orders: 0 })
    }
    return out
  })()
  const max = Math.max(1, ...series.map((d) => d.revenue))
  const kpi = (label: string, value: string) => (
    <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">{label}</p><p className="mt-1 text-2xl font-bold">{value}</p></CardContent></Card>
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{copy.reports}</h1>
        <Select value={days} onChange={(e) => setDays(e.target.value)} className="w-40"
          options={[{ value: '7', label: copy.last7 }, { value: '30', label: copy.last30 }, { value: '90', label: copy.last90 }, { value: '365', label: copy.last12 }]} />
      </div>
      {error && <p role="alert" className="text-destructive">{error}</p>}
      {!data && !error && <p className="text-muted-foreground">{copy.loading}</p>}
      {data && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {kpi(copy.orders, String(data.totals.orders))}
            {kpi(copy.revenue, formatPrice(data.totals.revenue, locale))}
            {kpi(copy.averageOrder, formatPrice(data.totals.averageOrder, locale))}
            {kpi(copy.cashAwaiting, `${formatPrice(data.totals.cashAwaiting.amount, locale)} (${data.totals.cashAwaiting.orders})`)}
            {kpi(copy.discounts, formatPrice(data.totals.discounts, locale))}
            {kpi(copy.shippingCharged, formatPrice(data.totals.shipping, locale))}
            {kpi(copy.taxCollected, formatPrice(data.totals.tax, locale))}
          </div>

          <Card>
            <CardHeader><CardTitle>{copy.revenuePerDay}</CardTitle></CardHeader>
            <CardContent>
              {series.every((d) => d.orders === 0) ? <p className="text-muted-foreground">{copy.noOrdersPeriod}</p> : (
                <>
                  <ul className="space-y-2 md:hidden">
                    {series.map((d) => (
                      <li key={d.date} className="flex items-center justify-between gap-3 text-sm">
                        <span className="text-muted-foreground">{d.date}</span>
                        <span className="font-medium">{formatPrice(d.revenue, locale)}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="hidden overflow-x-auto md:block">
                    <div className="flex h-48 items-end gap-1" role="img" aria-label={copy.revenuePerDay}>
                      {series.map((d, index) => (
                        <div key={d.date} className="flex h-full w-6 shrink-0 flex-col justify-end" title={`${d.date}: ${formatPrice(d.revenue, locale)}`}>
                          <div
                            className={`w-full rounded-t ${d.revenue > 0 ? "bg-sky-700" : "bg-slate-200"}`}
                            style={{ height: `${d.revenue > 0 ? Math.max(12, (d.revenue / max) * 100) : 4}%` }}
                          />
                          <span className="mt-1 h-4 truncate text-center text-[10px] text-muted-foreground">
                            {index % 5 === 0 || d.revenue > 0 ? d.date.slice(5) : ""}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>{copy.ordersByStatus}</CardTitle></CardHeader>
              <CardContent>
                <table className="w-full text-sm"><tbody>
                  {data.byStatus.map((s) => (
                    <tr key={s.status} className="border-b"><td className="py-2"><Badge variant="outline">{orderStatusLabel(s.status, locale)}</Badge></td><td>{s.orders}</td><td className="text-end">{formatPrice(s.total, locale)}</td></tr>
                  ))}
                </tbody></table>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>{copy.salesByRegion}</CardTitle></CardHeader>
              <CardContent>
                <table className="w-full text-sm"><tbody>
                  {data.byZone.map((z) => (
                    <tr key={z.zone} className="border-b"><td className="py-2">{placeLabel(z.zone, locale)}</td><td>{z.orders}</td><td className="text-end">{formatPrice(z.revenue, locale)}</td></tr>
                  ))}
                </tbody></table>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader><CardTitle>{copy.topProducts}</CardTitle></CardHeader>
            <CardContent>
              <table className="w-full text-sm">
                <thead><tr className="border-b text-start text-muted-foreground"><th className="py-2 text-start">{copy.product}</th><th className="text-start">{copy.units}</th><th className="text-end">{copy.revenue}</th></tr></thead>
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
