'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Button, Card, CardContent, CardHeader, CardTitle, Select } from '@/components/admin/ui'
import { formatPrice } from '@/lib/utils'
import { adminCopy, fillCopy, orderStatusLabel, placeLabel } from '@/lib/admin-copy'
import { deliveryCompanyLabel } from '@/lib/delivery'

type OrderRow = {
  id: string
  orderNumber: string
  customerName: string
  customerPhone: string
  shippingCity: string
  status: string
  total: number
  deliveryCompany: string | null
  deliveryCompanyId: string | null
  deliveryCompanyRef?: { nameEn: string; nameAr: string; nameHe: string } | null
}

type Company = { id: string; nameEn: string; nameAr: string; nameHe: string }

export function DeliveryBoard({
  locale,
  mode,
}: {
  locale: string
  mode: 'preparation' | 'delivery'
}) {
  const [orders, setOrders] = useState<OrderRow[]>([])
  const [companies, setCompanies] = useState<Company[]>([])
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [assignCompany, setAssignCompany] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)

  const statuses = mode === 'preparation' ? ['CONFIRMED', 'PREPARING'] : ['PREPARING', 'OUT_FOR_DELIVERY']

  async function load() {
    setLoading(true)
    const results = await Promise.all(
      statuses.map(async (status) => {
        const res = await fetch(`/api/orders?status=${status}&limit=100`)
        const data = await res.json()
        return data.orders as OrderRow[]
      })
    )
    const merged = results.flat().sort((a, b) => a.orderNumber.localeCompare(b.orderNumber))
    setOrders(merged)
    const cRes = await fetch('/api/delivery-companies?active=true')
    const cData = await cRes.json()
    setCompanies(cData.companies || [])
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [mode])

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  async function markPreparing(orderId: string) {
    await fetch(`/api/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'PREPARING' }),
    })
    await load()
  }

  async function assign(orderId: string) {
    const companyId = assignCompany[orderId]
    if (!companyId) return
    await fetch(`/api/orders/${orderId}/assign-courier`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deliveryCompanyId: companyId }),
    })
    await load()
  }

  const manifestHref = useMemo(() => {
    if (selected.size === 0) return null
    const ids = Array.from(selected).join(',')
    return `/${locale}/admin/delivery/manifest/print?ids=${encodeURIComponent(ids)}`
  }, [locale, selected])

  const copy = adminCopy(locale)
  const companyLabel = (c: Company) =>
    locale === 'ar' ? c.nameAr : locale === 'he' ? c.nameHe : c.nameEn

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {manifestHref && (
          <Link href={manifestHref}>
            <Button variant="outline">{fillCopy(copy.printManifest, { count: selected.size })}</Button>
          </Link>
        )}
        <Button variant="outline" onClick={() => load()}>
          {copy.refresh}
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            {mode === 'preparation' ? copy.preparationQueue : copy.deliveryHandoff}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-muted-foreground">{copy.loadingOrders}</p>
          ) : orders.length === 0 ? (
            <p className="text-muted-foreground">{copy.emptyQueue}</p>
          ) : (
            <div className="space-y-3">
              {orders.map((o) => (
                <div
                  key={o.id}
                  className="flex flex-wrap items-center gap-3 rounded-lg border p-3"
                >
                  <label className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center">
                    <input
                      type="checkbox"
                      checked={selected.has(o.id)}
                      onChange={() => toggle(o.id)}
                      aria-label={`Select ${o.orderNumber}`}
                    />
                  </label>
                  <div className="min-w-[120px] font-mono text-sm">{o.orderNumber}</div>
                  <div className="flex-1">
                    <p className="font-medium">{o.customerName}</p>
                    <p className="text-sm text-muted-foreground">
                      <span dir="ltr" className="inline-block [unicode-bidi:isolate]">{o.customerPhone}</span>
                      {' · '}
                      {placeLabel(o.shippingCity, locale)} · {orderStatusLabel(o.status, locale)}
                    </p>
                    {o.deliveryCompany && (
                      <p className="text-sm text-purple-700">{copy.courier}: {o.deliveryCompanyRef ? deliveryCompanyLabel(o.deliveryCompanyRef, locale) : o.deliveryCompany}</p>
                    )}
                  </div>
                  <div className="font-semibold">{formatPrice(o.total, locale)}</div>
                  <div className="flex flex-wrap gap-2">
                    {mode === 'preparation' && o.status === 'CONFIRMED' && (
                      <Button size="sm" onClick={() => markPreparing(o.id)}>
                        {copy.startPreparing}
                      </Button>
                    )}
                    {mode === 'delivery' && (
                      <>
                        <Select
                          value={assignCompany[o.id] || ''}
                          onChange={(e) =>
                            setAssignCompany({ ...assignCompany, [o.id]: e.target.value })
                          }
                          className="w-44"
                          placeholder={copy.selectCourier}
                          options={companies.map((c) => ({
                            value: c.id,
                            label: companyLabel(c),
                          }))}
                        />
                        <Button
                          size="sm"
                          onClick={() => assign(o.id)}
                          disabled={!assignCompany[o.id]}
                        >
                          {copy.handToCourier}
                        </Button>
                      </>
                    )}
                    <Link href={`/${locale}/admin/orders/${o.id}/print?doc=receipt`}>
                      <Button size="sm" variant="outline">
                        {copy.receipt}
                      </Button>
                    </Link>
                    <Link href={`/${locale}/admin/orders/${o.id}/print?doc=label`}>
                      <Button size="sm" variant="outline">
                        {copy.label}
                      </Button>
                    </Link>
                    <Link href={`/${locale}/admin/orders/${o.id}/print`}>
                      <Button size="sm" variant="ghost">
                        {copy.slip}
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}