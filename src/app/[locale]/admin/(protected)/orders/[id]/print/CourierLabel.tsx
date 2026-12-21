'use client'

import { useRef } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { formatPrice } from '@/lib/utils'
import { pickLocale } from '@/lib/admin-copy'
import { Button } from '@/components/admin/ui'
import { Printer, ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { resolveDeliveryCompanyLabel, storeDisplayName } from '@/lib/delivery'

type Order = {
  id: string
  orderNumber: string
  customerName: string
  customerPhone: string
  customerPhoneSecondary: string | null
  shippingAddress: string
  shippingCity: string
  shippingArea: string | null
  deliveryInstructions: string | null
  deliveryCompany: string | null
  trackingNumber: string | null
  total: number
  paymentMethod: string
  items: Array<{ quantity: number }>
}

export function CourierLabel({
  order,
  storeSettings,
  format,
  locale,
}: {
  order: Order
  storeSettings: Record<string, string>
  format: 'a5' | 'thermal'
  locale: string
}) {
  const printRef = useRef<HTMLDivElement>(null)
  const storeName = storeDisplayName(storeSettings, locale)
  const pieces = order.items.reduce((s, i) => s + i.quantity, 0)
  const L = (en: string, ar: string, he: string) => pickLocale(locale, en, ar, he)
  const boxClass =
    format === 'thermal'
      ? 'print-thermal w-[80mm] bg-white p-3 text-xs font-bold'
      : 'print-a5 w-[148mm] max-w-full bg-white p-4 shadow-lg'

  return (
    <>
      <div className="no-print sticky top-16 z-20 flex flex-wrap items-center justify-between gap-2 border-b bg-background px-3 py-2 shadow">
        <Link href={`/${locale}/admin/orders/${order.id}`}>
          <Button variant="ghost" leftIcon={<ArrowLeft className="h-4 w-4" />}>
            {L('Back', 'رجوع', 'חזרה')}
          </Button>
        </Link>
        <Button onClick={() => window.print()} leftIcon={<Printer className="h-4 w-4" />}>
          {L('Print label', 'طباعة الملصق', 'הדפסת מדבקה')}
        </Button>
      </div>
      <div className="flex justify-center px-3 pt-4 print:px-0 print:pt-0">
        <div ref={printRef} className={boxClass}>
          <div className="flex justify-between border-2 border-black p-2">
            <div>
              <p className="text-lg">{storeName}</p>
              <p className="text-sm font-mono">{order.orderNumber}</p>
              {order.deliveryCompany && (
                <p className="text-sm">
                  {L('Courier', 'شركة التوصيل', 'שליח')}: {resolveDeliveryCompanyLabel(order.deliveryCompany, locale)}
                </p>
              )}
              {order.trackingNumber && <p className="text-xs">{L('Ref', 'المرجع', 'אסמכתא')}: {order.trackingNumber}</p>}
            </div>
            <QRCodeSVG value={order.orderNumber} size={64} />
          </div>
          <div className="mt-3 border-2 border-black p-3">
            <p className="text-xl">{order.customerName}</p>
            <p className="text-lg" dir="ltr">{order.customerPhone}</p>
            {order.customerPhoneSecondary && <p dir="ltr">{order.customerPhoneSecondary}</p>}
            <p className="mt-2 text-base font-normal">{order.shippingAddress}</p>
            {order.shippingArea && <p className="font-normal">{order.shippingArea}</p>}
            <p>{order.shippingCity}</p>
            {order.deliveryInstructions && (
              <p className="mt-2 border-t pt-2 font-normal">{order.deliveryInstructions}</p>
            )}
          </div>
          <div className="mt-3 flex justify-between border-2 border-black p-2 text-lg">
            <span>{L('COD', 'الدفع عند الاستلام', 'מזומן במסירה')} {formatPrice(order.total, locale)}</span>
            <span>{pieces} {L('pcs', 'قطع', 'פריטים')}</span>
          </div>
        </div>
      </div>
    </>
  )
}