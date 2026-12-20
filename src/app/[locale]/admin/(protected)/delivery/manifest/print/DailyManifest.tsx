'use client'

import { Button } from '@/components/admin/ui'
import { formatPrice } from '@/lib/utils'
import { Printer, ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { storeDisplayName } from '@/lib/delivery'

export type ManifestOrder = {
  id: string
  orderNumber: string
  customerName: string
  customerPhone: string
  shippingCity: string
  shippingArea: string | null
  total: number
  deliveryCompany: string | null
  status: string
}

export function DailyManifest({
  orders,
  companyName,
  manifestDate,
  locale,
  storeSettings = {},
}: {
  orders: ManifestOrder[]
  companyName: string | null
  manifestDate: string
  locale: string
  storeSettings?: Record<string, string>
}) {
  const totalCod = orders.reduce((s, o) => s + o.total, 0)
  const brand = storeDisplayName(storeSettings, locale)

  return (
    <>
      <div className="no-print fixed inset-x-0 top-0 z-50 flex items-center justify-between bg-background p-4 shadow">
        <Link href={`/${locale}/admin/delivery`}>
          <Button variant="ghost" leftIcon={<ArrowLeft className="h-4 w-4" />}>
            Back to delivery
          </Button>
        </Link>
        <Button onClick={() => window.print()} leftIcon={<Printer className="h-4 w-4" />}>
          Print manifest
        </Button>
      </div>
      <div className="mx-auto max-w-4xl px-3 pt-20 print:px-0 print:pt-0">
        <div className="print-a5 bg-white p-4 shadow-lg print:p-8 print:shadow-none">
          <header className="border-b pb-4">
            <h1 className="text-2xl font-bold">{brand} — Daily manifest</h1>
            <p className="text-sm text-gray-600">Date: {manifestDate}</p>
            {companyName && (
              <p className="text-sm">
                Courier: <span className="font-semibold">{companyName}</span>
              </p>
            )}
            <p className="text-sm">Orders: {orders.length}</p>
          </header>
          <div className="mt-4 space-y-3 md:hidden print:hidden">
            {orders.map((o, idx) => (
              <div key={o.id} className="space-y-1 rounded-lg border p-3 text-sm">
                <p className="font-medium">{idx + 1}. <span className="font-mono">{o.orderNumber}</span></p>
                <p>{o.customerName}</p>
                <p dir="ltr" className="text-start">{o.customerPhone}</p>
                <p>{o.shippingCity}{o.shippingArea ? ` — ${o.shippingArea}` : ''}</p>
                <p>{o.deliveryCompany || '—'}</p>
                <p className="font-semibold">{formatPrice(o.total, locale)}</p>
                <p>{o.status}</p>
              </div>
            ))}
            <p className="pt-2 text-end font-bold">Total COD (manifest) {formatPrice(totalCod, locale)}</p>
          </div>
          <div className="hidden overflow-x-auto md:block print:block">
          <table className="mt-4 w-full text-sm">
            <thead>
              <tr className="border-b text-left text-gray-600">
                <th className="py-2">#</th>
                <th>Order</th>
                <th>Customer</th>
                <th>Phone</th>
                <th>City / Area</th>
                <th>Courier</th>
                <th className="text-end">COD</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o, idx) => (
                <tr key={o.id} className="border-b">
                  <td className="py-2">{idx + 1}</td>
                  <td className="font-mono">{o.orderNumber}</td>
                  <td>{o.customerName}</td>
                  <td>{o.customerPhone}</td>
                  <td>
                    {o.shippingCity}
                    {o.shippingArea ? ` — ${o.shippingArea}` : ''}
                  </td>
                  <td>{o.deliveryCompany || '—'}</td>
                  <td className="text-end">{formatPrice(o.total, locale)}</td>
                  <td>{o.status}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={6} className="pt-4 text-end font-semibold">
                  Total COD (manifest)
                </td>
                <td className="pt-4 text-end font-bold">{formatPrice(totalCod, locale)}</td>
                <td />
              </tr>
            </tfoot>
          </table>
          </div>
          <p className="mt-8 text-xs text-gray-500">
            Handing parcels to a courier is not recorded as collected cash. Record collections in
            Settlements after delivery.
          </p>
        </div>
      </div>
    </>
  )
}