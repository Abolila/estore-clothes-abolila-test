'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Select } from '@/components/admin/ui'
import { formatPrice } from '@/lib/utils'
import { adminCopy } from '@/lib/admin-copy'

type OrderRow = {
  id: string
  orderNumber: string
  customerName: string
  total: number
  paymentStatus: string
  status: string
  deliveryCompany: string | null
  cashCollection: { amount: number; collectedAt: string } | null
}

type Settlement = {
  id: string
  expectedAmount: number
  receivedAmount: number
  status: string
  deliveryCompany: { nameEn: string; nameAr: string; nameHe: string }
  createdAt: string
}

type Company = { id: string; nameEn: string; nameAr: string; nameHe: string }

export function SettlementsPanel({ locale }: { locale: string }) {
  const copy = adminCopy(locale)
  const [orders, setOrders] = useState<OrderRow[]>([])
  const [settlements, setSettlements] = useState<Settlement[]>([])
  const [companies, setCompanies] = useState<Company[]>([])
  const [companyId, setCompanyId] = useState('')
  const [receivedAmount, setReceivedAmount] = useState('')
  const [recordAmount, setRecordAmount] = useState<Record<string, string>>({})

  async function load() {
    const [delivered, pending, settleRes, compRes] = await Promise.all([
      fetch('/api/orders?status=DELIVERED&limit=100').then((r) => r.json()),
      fetch('/api/orders?status=OUT_FOR_DELIVERY&limit=100').then((r) => r.json()),
      fetch('/api/settlements').then((r) => r.json()),
      fetch('/api/delivery-companies').then((r) => r.json()),
    ])
    const merged = [...(delivered.orders || []), ...(pending.orders || [])] as OrderRow[]
    setOrders(merged.filter((o) => o.paymentStatus !== 'PAID' && !o.cashCollection))
    setSettlements(settleRes.settlements || [])
    setCompanies(compRes.companies || [])
  }

  useEffect(() => {
    load()
  }, [])

  async function recordCash(orderId: string) {
    const order = orders.find((row) => row.id === orderId)
    const amount = Number(recordAmount[orderId] ?? order?.total)
    if (!amount || amount <= 0) return
    await fetch(`/api/orders/${orderId}/cash-collection`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount }),
    })
    await load()
  }

  async function createSettlement() {
    if (!companyId) return
    const eligible = orders.filter((o) => o.cashCollection && o.deliveryCompany)
    await fetch('/api/settlements', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        deliveryCompanyId: companyId,
        receivedAmount: receivedAmount ? Number(receivedAmount) : undefined,
        orderIds: eligible.map((o) => o.id),
      }),
    })
    setReceivedAmount('')
    await load()
  }

  const codOrders = orders.filter((o) => !o.cashCollection)

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{copy.recordCollectedCash}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            {copy.settlementsNote}
          </p>
          {codOrders.length === 0 ? (
            <p className="text-muted-foreground">{copy.noPendingCash}</p>
          ) : (
            codOrders.map((o) => (
              <div key={o.id} className="flex flex-wrap items-center gap-2 border-b py-2">
                <span className="font-mono text-sm">{o.orderNumber}</span>
                <span>{o.customerName}</span>
                <span className="font-medium">{formatPrice(o.total, locale)}</span>
                <Input
                  type="number"
                  className="w-28"
                  placeholder={copy.amount}
                  value={recordAmount[o.id] || String(o.total)}
                  onChange={(e) =>
                    setRecordAmount({ ...recordAmount, [o.id]: e.target.value })
                  }
                />
                <Button size="sm" onClick={() => recordCash(o.id)}>
                  {copy.recordCollection}
                </Button>
                <Link href={`/${locale}/admin/orders/${o.id}`}>
                  <Button size="sm" variant="ghost">
                    {copy.view}
                  </Button>
                </Link>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{copy.courierSettlements}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <Select
              value={companyId}
              onChange={(e) => setCompanyId(e.target.value)}
              className="w-full sm:w-56"
              placeholder={copy.deliveryCompany}
              options={companies.map((c) => ({
                value: c.id,
                label: locale === 'ar' ? c.nameAr : locale === 'he' ? c.nameHe : c.nameEn,
              }))}
            />
            <Input
              type="number"
              placeholder={copy.amountReceived}
              value={receivedAmount}
              onChange={(e) => setReceivedAmount(e.target.value)}
              className="w-full sm:w-56"
            />
            <Button onClick={createSettlement} disabled={!companyId} className="w-full sm:w-auto">
              {copy.createSettlement}
            </Button>
          </div>
          <div className="space-y-3 md:hidden">
            {settlements.map((s) => (
              <div key={s.id} className="space-y-1 rounded-lg border p-3 text-sm">
                <p className="font-medium">{new Date(s.createdAt).toLocaleDateString(locale)}</p>
                <p>{locale === 'ar' ? s.deliveryCompany.nameAr : locale === 'he' ? s.deliveryCompany.nameHe : s.deliveryCompany.nameEn}</p>
                <p>{copy.expected}: {formatPrice(s.expectedAmount, locale)}</p>
                <p>{copy.received}: {formatPrice(s.receivedAmount, locale)}</p>
                <p>{s.status === 'PENDING' ? (locale === 'ar' ? 'قيد الانتظار' : locale === 'he' ? 'ממתין' : 'Pending') : s.status === 'SETTLED' ? (locale === 'ar' ? 'مسوّاة' : locale === 'he' ? 'הוסדר' : 'Settled') : s.status === 'DISPUTED' ? (locale === 'ar' ? 'متنازع عليها' : locale === 'he' ? 'במחלוקת' : 'Disputed') : s.status}</p>
              </div>
            ))}
          </div>
          <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-start text-muted-foreground">
                <th className="py-2 text-start">{copy.date}</th>
                <th className="text-start">{copy.company}</th>
                <th className="text-start">{copy.expected}</th>
                <th className="text-start">{copy.received}</th>
                <th className="text-start">{copy.status}</th>
              </tr>
            </thead>
            <tbody>
              {settlements.map((s) => (
                <tr key={s.id} className="border-b">
                  <td className="py-2">{new Date(s.createdAt).toLocaleDateString(locale)}</td>
                  <td>{locale === 'ar' ? s.deliveryCompany.nameAr : locale === 'he' ? s.deliveryCompany.nameHe : s.deliveryCompany.nameEn}</td>
                  <td>{formatPrice(s.expectedAmount, locale)}</td>
                  <td>{formatPrice(s.receivedAmount, locale)}</td>
                  <td>{s.status === 'PENDING' ? (locale === 'ar' ? 'قيد الانتظار' : locale === 'he' ? 'ממתין' : 'Pending') : s.status === 'SETTLED' ? (locale === 'ar' ? 'مسوّاة' : locale === 'he' ? 'הוסדר' : 'Settled') : s.status === 'DISPUTED' ? (locale === 'ar' ? 'متنازع عليها' : locale === 'he' ? 'במחלוקת' : 'Disputed') : s.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}