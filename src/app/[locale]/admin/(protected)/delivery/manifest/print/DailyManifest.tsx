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
      <div className="mx-auto max-w-4xl pt-20 print:pt-0">
        <div className="print-a5 bg-white p-8 shadow-lg print:shadow-none">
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
          <table className="mt-4 w-full text-sm">
            <thead>
              <tr className="border-b text-left text-gray-600">
                <th className="py-2 pe-3">#</th>
                <th className="pe-3">Order</th>
                <th className="pe-3">Customer</th>
                <th className="pe-3">Phone</th>
                <th className="pe-3">City / Area</th>
                <th className="pe-3">Courier</th>
                <th className="pe-3 text-end">COD</th>
                <th className="ps-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o, idx) => (
                <tr key={o.id} className="border-b">
                  <td className="py-2 pe-3">{idx + 1}</td>
                  <td className="pe-3 font-mono">{o.orderNumber}</td>
                  <td className="pe-3">{o.customerName}</td>
                  <td className="whitespace-nowrap pe-3" dir="ltr">{o.customerPhone || '—'}</td>
                  <td className="pe-3">
                    {o.shippingCity}
                    {o.shippingArea ? ` — ${o.shippingArea}` : ''}
                  </td>
                  <td className="pe-3">{o.deliveryCompany || '—'}</td>
                  <td className="whitespace-nowrap pe-3 text-end">{formatPrice(o.total, locale)}</td>
                  <td className="whitespace-nowrap ps-3">{o.status}</td>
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
          <p className="mt-8 text-xs text-gray-500">
            Handing parcels to a courier is not recorded as collected cash. Record collections in
            Settlements after delivery.
          </p>
        </div>
      </div>
    </>
  )
}