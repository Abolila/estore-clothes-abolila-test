'use client'

import { useSearchParams, useParams } from 'next/navigation'
import { codNotice } from '@/lib/delivery'

export default function OrderConfirmationPage() {
  const params = useParams() as { locale: string }
  const search = useSearchParams()
  const orderNumber = search.get('orderNumber')
  const locale = params.locale
  const isRtl = locale === 'ar' || locale === 'he'

  const title =
    locale === 'ar'
      ? 'تم استلام طلبك'
      : locale === 'he'
        ? 'ההזמנה התקבלה'
        : 'Order received'

  return (
    <main className="mx-auto max-w-md p-8 text-center" dir={isRtl ? 'rtl' : 'ltr'}>
      <p className="text-2xl font-bold">أبوليلى</p>
      <h1 className="mt-4 text-xl font-semibold">{title}</h1>
      {orderNumber && (
        <p className="mt-2 font-mono text-lg">{orderNumber}</p>
      )}
      <p className="mt-6 text-sm leading-relaxed text-gray-700">{codNotice(locale)}</p>
    </main>
  )
}