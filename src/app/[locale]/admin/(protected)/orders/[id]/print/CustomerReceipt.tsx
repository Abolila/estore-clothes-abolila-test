'use client'

import { useRef } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { formatPrice } from '@/lib/utils'
import { pickLocale } from '@/lib/admin-copy'
import { Button } from '@/components/admin/ui'
import { Printer, ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { codNotice, storeDisplayName } from '@/lib/delivery'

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
  subtotal: number
  shippingCost: number
  tax: number
  discount: number
  total: number
  paymentMethod: string
  createdAt: Date
  items: Array<{
    nameEn: string
    nameAr: string
    size: string | null
    color: string | null
    quantity: number
    price: number
  }>
}

export function CustomerReceipt({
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
  const L = (en: string, ar: string, he: string) => pickLocale(locale, en, ar, he)

  const boxClass =
    format === 'thermal'
      ? 'print-thermal w-[80mm] bg-white p-3 text-xs'
      : 'print-a5 w-[148mm] max-w-full min-h-[210mm] bg-white p-6 shadow-lg'

  return (
    <>
      <div className="no-print sticky top-16 z-20 flex flex-wrap items-center justify-between gap-2 border-b bg-background px-3 py-2 shadow">
        <Link href={`/${locale}/admin/orders/${order.id}`}>
          <Button variant="ghost" leftIcon={<ArrowLeft className="h-4 w-4" />}>
            {L('Back', 'رجوع', 'חזרה')}
          </Button>
        </Link>
        <Button onClick={() => window.print()} leftIcon={<Printer className="h-4 w-4" />}>
          {L('Print receipt', 'طباعة الإيصال', 'הדפסת קבלה')}
        </Button>
      </div>
      <div className="flex justify-center px-3 pt-4 print:px-0 print:pt-0">
        <div ref={printRef} className={boxClass}>
          <ReceiptHeader
            storeName={storeName}
            orderNumber={order.orderNumber}
            subtitle={L('Customer receipt', 'إيصال العميل', 'קבלת לקוח')}
          />
          <p className="mt-2 text-center text-[11px] leading-snug">{codNotice(locale)}</p>
          <div className="mt-3 border-t pt-2 text-sm">
            <p className="font-bold">{order.customerName}</p>
            <p dir="ltr">{order.customerPhone}</p>
            {order.customerPhoneSecondary && <p dir="ltr">{order.customerPhoneSecondary}</p>}
            <p className="mt-1">{order.shippingAddress}</p>
            {order.shippingArea && <p>{order.shippingArea}</p>}
            <p>{order.shippingCity}</p>
            {order.deliveryInstructions && (
              <p className="mt-1 text-gray-600">{order.deliveryInstructions}</p>
            )}
          </div>
          <table className="mt-3 w-full text-sm">
            <tbody>
              {order.items.map((item, i) => (
                <tr key={i} className="border-b">
                  <td className="py-1">
                    {item.nameAr || item.nameEn}
                    <span className="text-gray-500">
                      {' '}
                      ×{item.quantity}
                    </span>
                  </td>
                  <td className="py-1 text-end">{formatPrice(item.price * item.quantity, locale)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-3 space-y-1 text-sm">
            <div className="flex justify-between">
              <span>{L('Subtotal', 'المجموع', 'סכום ביניים')}</span>
              <span>{formatPrice(order.subtotal, locale)}</span>
            </div>
            <div className="flex justify-between">
              <span>{L('Shipping', 'التوصيل', 'משלוח')}</span>
              <span>{formatPrice(order.shippingCost, locale)}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between">
                <span>{L('Discount', 'خصم', 'הנחה')}</span>
                <span>-{formatPrice(order.discount, locale)}</span>
              </div>
            )}
            {order.tax > 0 && (
              <div className="flex justify-between">
                <span>Tax</span>
                <span>{formatPrice(order.tax, locale)}</span>
              </div>
            )}
            <div className="flex justify-between border-t pt-2 text-lg font-bold">
              <span>{L('Total (COD)', 'الإجمالي (عند الاستلام)', 'סה״כ (במסירה)')}</span>
              <span>{formatPrice(order.total, locale)}</span>
            </div>
          </div>
          <div className="mt-4 flex justify-center">
            <QRCodeSVG value={order.orderNumber} size={format === 'thermal' ? 56 : 72} />
          </div>
          <p className="mt-2 text-center text-xs text-gray-500">
            {new Date(order.createdAt).toLocaleString(locale)}
          </p>
        </div>
      </div>
    </>
  )
}

function ReceiptHeader({
  storeName,
  orderNumber,
  subtitle,
}: {
  storeName: string
  orderNumber: string
  subtitle: string
}) {
  return (
    <div className="border-b pb-2 text-center">
      <h1 className="text-lg font-bold">{storeName}</h1>
      <p className="text-sm font-mono">{orderNumber}</p>
      <p className="text-xs text-gray-500">{subtitle}</p>
    </div>
  )
}