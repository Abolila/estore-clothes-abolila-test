'use client'

import { Button } from '@/components/admin/ui'
import { formatPrice } from '@/lib/utils'
import { orderStatusLabel, pickLocale } from '@/lib/admin-copy'
import { Printer, ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { resolveDeliveryCompanyLabel, storeDisplayName } from '@/lib/delivery'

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

export function ManifestEmpty({ locale }: { locale: string }) {
  const L = (en: string, ar: string, he: string) => pickLocale(locale, en, ar, he)
  return (
    <div className="mx-auto max-w-lg space-y-4 px-3 py-8">
      <h1 className="text-2xl font-bold">
        {L('No orders selected', 'لم يتم اختيار طلبات', 'לא נבחרו הזמנות')}
      </h1>
      <p className="text-muted-foreground">
        {L(
          'Choose one or more orders on the delivery board, then print the manifest.',
          'اختر طلباً واحداً أو أكثر من لوحة التوصيل ثم اطبع كشف التسليم.',
          'בחרו הזמנה אחת או יותר בלוח המשלוחים ואז הדפיסו את רשימת המסירה.'
        )}
      </p>
      <Link
        href={`/${locale}/admin/delivery`}
        className="inline-flex min-h-11 items-center rounded-lg border px-4 text-sm font-medium"
      >
        {L('Back to delivery', 'العودة إلى التوصيل', 'חזרה למשלוחים')}
      </Link>
    </div>
  )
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
  const L = (en: string, ar: string, he: string) => pickLocale(locale, en, ar, he)

  return (
    <>
      <div className="no-print sticky top-16 z-20 flex flex-wrap items-center justify-between gap-2 border-b bg-background px-3 py-2 shadow">
        <Link href={`/${locale}/admin/delivery`}>
          <Button variant="ghost" leftIcon={<ArrowLeft className="h-4 w-4" />}>
            {L('Back to delivery', 'العودة إلى التوصيل', 'חזרה למשלוחים')}
          </Button>
        </Link>
        <Button onClick={() => window.print()} leftIcon={<Printer className="h-4 w-4" />}>
          {L('Print manifest', 'طباعة الكشف', 'הדפסת רשימה')}
        </Button>
      </div>
      <div className="mx-auto max-w-4xl px-3 pt-4 print:px-0 print:pt-0">
        <div className="print-a5 bg-white p-4 shadow-lg print:p-8 print:shadow-none">
          <header className="border-b pb-4">
            <h1 className="text-2xl font-bold">
              {brand} — {L('Daily manifest', 'كشف التسليم اليومي', 'רשימת מסירה יומית')}
            </h1>
            <p className="text-sm text-gray-600">{L('Date', 'التاريخ', 'תאריך')}: {manifestDate}</p>
            {companyName && (
              <p className="text-sm">
                {L('Courier', 'شركة التوصيل', 'שליח')}: <span className="font-semibold">{companyName}</span>
              </p>
            )}
            <p className="text-sm">{L('Orders', 'الطلبات', 'הזמנות')}: {orders.length}</p>
          </header>
          <div className="mt-4 space-y-3 md:hidden print:hidden">
            {orders.map((o, idx) => (
              <div key={o.id} className="space-y-1 rounded-lg border p-3 text-sm">
                <p className="font-medium">{idx + 1}. <span className="font-mono">{o.orderNumber}</span></p>
                <p>{o.customerName}</p>
                <p dir="ltr" className="text-start">{o.customerPhone}</p>
                <p>{o.shippingCity}{o.shippingArea ? ` — ${o.shippingArea}` : ''}</p>
                <p>{resolveDeliveryCompanyLabel(o.deliveryCompany, locale)}</p>
                <p className="font-semibold">{formatPrice(o.total, locale)}</p>
                <p>{orderStatusLabel(o.status, locale)}</p>
              </div>
            ))}
            <p className="pt-2 text-end font-bold">
              {L('Total COD (manifest)', 'إجمالي الدفع عند الاستلام', 'סה״כ מזומן במסירה')} {formatPrice(totalCod, locale)}
            </p>
          </div>
          <div className="hidden overflow-x-auto md:block print:block">
          <table className="mt-4 w-full text-sm">
            <thead>
              <tr className="border-b text-start text-gray-600">
                <th className="py-2 pe-3">#</th>
                <th className="pe-3">{L('Order', 'الطلب', 'הזמנה')}</th>
                <th className="pe-3">{L('Customer', 'العميل', 'לקוח')}</th>
                <th className="pe-3">{L('Phone', 'الهاتف', 'טלפון')}</th>
                <th className="pe-3">{L('City / Area', 'المدينة / المنطقة', 'עיר / אזור')}</th>
                <th className="pe-3">{L('Courier', 'شركة التوصيل', 'שליח')}</th>
                <th className="pe-3 text-end">{L('COD', 'عند الاستلام', 'מזומן')}</th>
                <th className="ps-3">{L('Status', 'الحالة', 'סטטוס')}</th>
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
                  <td className="pe-3">{resolveDeliveryCompanyLabel(o.deliveryCompany, locale)}</td>
                  <td className="whitespace-nowrap pe-3 text-end">{formatPrice(o.total, locale)}</td>
                  <td className="whitespace-nowrap ps-3">{orderStatusLabel(o.status, locale)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={6} className="pt-4 text-end font-semibold">
                  {L('Total COD (manifest)', 'إجمالي الدفع عند الاستلام', 'סה״כ מזומן במסירה')}
                </td>
                <td className="pt-4 text-end font-bold">{formatPrice(totalCod, locale)}</td>
                <td />
              </tr>
            </tfoot>
          </table>
          </div>
          <p className="mt-8 text-xs text-gray-500">
            {L(
              'Handing parcels to a courier is not recorded as collected cash. Record collections in Settlements after delivery.',
              'تسليم الطرود لشركة التوصيل لا يُسجَّل كتحصيل نقدي. سجّل التحصيل في التسويات بعد التسليم.',
              'מסירת חבילות לשליח אינה נרשמת כגביית מזומן. רשמו גבייה בהתחשבנויות אחרי המסירה.'
            )}
          </p>
        </div>
      </div>
    </>
  )
}
