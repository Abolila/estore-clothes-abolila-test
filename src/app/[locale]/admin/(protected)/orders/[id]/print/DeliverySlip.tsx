/**
 * @fileoverview Delivery slip component for printing
 *
 * @module app/[locale]/admin/orders/[id]/print/DeliverySlip
 */

'use client'

import { useRef } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { formatPrice } from '@/lib/utils'
import { colorLabel, pickLocale } from '@/lib/admin-copy'
import { resolveDeliveryCompanyLabel, storeDisplayName } from '@/lib/delivery'
import { Button } from '@/components/admin/ui'
import { Printer, ArrowLeft } from 'lucide-react'
import Link from 'next/link'

interface Order {
  id: string
  orderNumber: string
  customerName: string
  customerPhone: string
  shippingAddress: string
  shippingCity: string
  deliveryCompany: string | null
  total: number
  paymentMethod: string
  createdAt: Date
  items: Array<{
    nameEn: string
    nameAr: string
    size: string | null
    color: string | null
    quantity: number
  }>
}

interface DeliverySlipProps {
  order: Order
  storeSettings: Record<string, string>
  format: 'a5' | 'thermal'
  locale: string
}

const toolbarClass =
  'no-print sticky top-16 z-20 flex flex-wrap items-center justify-between gap-2 border-b bg-background px-3 py-2 shadow'

export function DeliverySlip({
  order,
  storeSettings,
  format,
  locale,
}: DeliverySlipProps) {
  const printRef = useRef<HTMLDivElement>(null)

  const handlePrint = () => {
    window.print()
  }

  const storeName = storeDisplayName(storeSettings, locale)
  const storePhone = storeSettings.store_phone || ''
  const storeAddress = storeSettings.store_address || ''
  const L = (en: string, ar: string, he: string) => pickLocale(locale, en, ar, he)
  const itemName = (item: Order['items'][number]) => item.nameAr || item.nameEn

  if (format === 'thermal') {
    return (
      <>
        <div className={toolbarClass}>
          <Link href={`/${locale}/admin/orders/${order.id}`}>
            <Button variant="ghost" leftIcon={<ArrowLeft className="h-4 w-4" />}>
              {L('Back to Order', 'العودة للطلب', 'חזרה להזמנה')}
            </Button>
          </Link>
          <div className="flex flex-wrap gap-2">
            <Link href={`/${locale}/admin/orders/${order.id}/print?format=a5`}>
              <Button variant="outline">{L('A5 Format', 'تنسيق A5', 'פורמט A5')}</Button>
            </Link>
            <Button onClick={handlePrint} leftIcon={<Printer className="h-4 w-4" />}>
              {L('Print', 'طباعة', 'הדפסה')}
            </Button>
          </div>
        </div>

        <div className="flex justify-center px-3 pt-4 print:px-0 print:pt-0">
          <div
            ref={printRef}
            className="print-thermal w-[80mm] bg-white p-3 text-xs"
          >
            <div className="text-center border-b border-dashed pb-2">
              <h1 className="text-lg font-bold">{storeName}</h1>
              {storePhone && <p dir="ltr">{storePhone}</p>}
            </div>

            <div className="border-b border-dashed py-2">
              <div className="flex justify-between">
                <span>{L('Order #', 'رقم الطلب', 'מספר הזמנה')}:</span>
                <span className="font-bold">{order.orderNumber}</span>
              </div>
              <div className="flex justify-between">
                <span>{L('Date', 'التاريخ', 'תאריך')}:</span>
                <span>{new Date(order.createdAt).toLocaleDateString(locale)}</span>
              </div>
            </div>

            <div className="border-b border-dashed py-2">
              <p className="font-bold">{order.customerName}</p>
              <p dir="ltr">{order.customerPhone}</p>
              <p className="text-[10px]">{order.shippingAddress}</p>
              <p>{order.shippingCity}</p>
            </div>

            <div className="border-b border-dashed py-2">
              {order.items.map((item, index) => (
                <div key={index} className="flex justify-between py-1">
                  <div>
                    <p className="font-medium">{itemName(item)}</p>
                    <p className="text-[10px] text-gray-600">
                      {item.size && `${L('Size', 'المقاس', 'מידה')}: ${item.size}`}
                      {item.size && item.color && ' | '}
                      {item.color && `${L('Color', 'اللون', 'צבע')}: ${colorLabel(item.color, locale)}`}
                    </p>
                  </div>
                  <span>×{item.quantity}</span>
                </div>
              ))}
            </div>

            <div className="py-2 text-center">
              <p className="text-lg font-bold">
                {order.paymentMethod === 'COD'
                  ? `${L('COD', 'الدفع عند الاستلام', 'מזומן במסירה')}: `
                  : `${L('Total', 'الإجمالي', 'סה״כ')}: `}
                {formatPrice(order.total, locale)}
              </p>
              {order.deliveryCompany && (
                <p className="text-[10px]">
                  {L('Via', 'عبر', 'דרך')}: {resolveDeliveryCompanyLabel(order.deliveryCompany, locale)}
                </p>
              )}
            </div>

            <div className="flex justify-center py-2">
              <QRCodeSVG value={order.orderNumber} size={60} />
            </div>

            <p className="text-center text-[10px]">{L('Thank you for your order!', 'شكراً لطلبك!', 'תודה על ההזמנה!')}</p>
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      <div className={toolbarClass}>
        <Link href={`/${locale}/admin/orders/${order.id}`}>
          <Button variant="ghost" leftIcon={<ArrowLeft className="h-4 w-4" />}>
            {L('Back to Order', 'العودة للطلب', 'חזרה להזמנה')}
          </Button>
        </Link>
        <div className="flex flex-wrap gap-2">
          <Link href={`/${locale}/admin/orders/${order.id}/print?format=thermal`}>
            <Button variant="outline">{L('Thermal Format', 'تنسيق حراري', 'פורמט תרמי')}</Button>
          </Link>
          <Button onClick={handlePrint} leftIcon={<Printer className="h-4 w-4" />}>
            {L('Print', 'طباعة', 'הדפסה')}
          </Button>
        </div>
      </div>

      <div className="flex justify-center px-3 pt-4 print:px-0 print:pt-0">
        <div
          ref={printRef}
          className="print-a5 w-[148mm] max-w-full min-h-[210mm] bg-white p-6 shadow-lg"
        >
          <div className="flex items-start justify-between border-b pb-4">
            <div>
              <h1 className="text-2xl font-bold">{storeName}</h1>
              {storePhone && <p className="text-sm text-gray-600" dir="ltr">{storePhone}</p>}
              {storeAddress && <p className="text-sm text-gray-600">{storeAddress}</p>}
            </div>
            <div className="text-end">
              <QRCodeSVG value={order.orderNumber} size={80} />
              <p className="mt-1 text-sm font-mono">{order.orderNumber}</p>
            </div>
          </div>

          <div className="mt-4 rounded-lg bg-gray-50 p-4">
            <h2 className="mb-2 text-sm font-semibold text-gray-500">{L('DELIVER TO:', 'التسليم إلى:', 'למסור אל:')}</h2>
            <p className="text-lg font-bold">{order.customerName}</p>
            <p className="text-lg" dir="ltr">{order.customerPhone}</p>
            <p className="mt-2">{order.shippingAddress}</p>
            <p className="font-medium">{order.shippingCity}</p>
          </div>

          <div className="mt-4">
            <h2 className="mb-2 text-sm font-semibold text-gray-500">{L('ORDER ITEMS:', 'منتجات الطلب:', 'פריטי ההזמנה:')}</h2>
            <table className="w-full">
              <thead>
                <tr className="border-b text-start text-sm text-gray-500">
                  <th className="pb-2">{L('Item', 'المنتج', 'פריט')}</th>
                  <th className="pb-2">{L('Size', 'المقاس', 'מידה')}</th>
                  <th className="pb-2">{L('Color', 'اللون', 'צבע')}</th>
                  <th className="pb-2 text-end">{L('Qty', 'الكمية', 'כמות')}</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item, index) => (
                  <tr key={index} className="border-b">
                    <td className="py-2">
                      <p className="font-medium">{itemName(item)}</p>
                    </td>
                    <td className="py-2" dir="ltr">{item.size || '-'}</td>
                    <td className="py-2">{item.color ? colorLabel(item.color, locale) : '-'}</td>
                    <td className="py-2 text-end font-medium">{item.quantity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-6 flex items-end justify-between border-t pt-4">
            <div>
              {order.deliveryCompany && (
                <p className="text-sm">
                  <span className="text-gray-500">{L('Delivery Company', 'شركة التوصيل', 'חברת משלוח')}: </span>
                  <span className="font-medium">
                    {resolveDeliveryCompanyLabel(order.deliveryCompany, locale)}
                  </span>
                </p>
              )}
              <p className="text-sm">
                <span className="text-gray-500">{L('Date', 'التاريخ', 'תאריך')}: </span>
                <span>{new Date(order.createdAt).toLocaleDateString(locale)}</span>
              </p>
            </div>
            <div className="text-end">
              <p className="text-sm text-gray-500">
                {order.paymentMethod === 'COD'
                  ? L('Cash on Delivery', 'الدفع عند الاستلام', 'מזומן במסירה')
                  : L('Paid', 'مدفوع', 'שולם')}
              </p>
              <p className="text-2xl font-bold">
                {formatPrice(order.total, locale)}
              </p>
            </div>
          </div>

          <div className="mt-8 border-t pt-4">
            <div className="flex justify-between">
              <div className="w-1/3 border-b border-dashed">
                <p className="text-xs text-gray-500">{L('Customer Signature', 'توقيع العميل', 'חתימת הלקוח')}</p>
              </div>
              <div className="w-1/3 border-b border-dashed">
                <p className="text-xs text-gray-500">{L('Driver Signature', 'توقيع السائق', 'חתימת הנהג')}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
