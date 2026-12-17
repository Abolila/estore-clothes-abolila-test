'use client'

import { useEffect, useMemo, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { codNotice, localizedZoneName } from '@/lib/delivery'
import { readStoreCart, type StoreCartItem } from '@/lib/store-cart'
import { formatPrice } from '@/lib/utils'

type Zone = {
  id: string
  nameAr: string
  nameEn: string
  nameHe: string
  rate: number
  estimatedDays: number
  cities: Array<{
    id: string
    nameAr: string
    nameEn: string
    nameHe: string
    rate: number | null
  }>
}

export default function CheckoutPage() {
  const { locale } = useParams() as { locale: string }
  const router = useRouter()
  const isRtl = locale === 'ar' || locale === 'he'

  const [items, setItems] = useState<StoreCartItem[]>([])
  const [zones, setZones] = useState<Zone[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [form, setForm] = useState({
    customerName: '',
    customerPhone: '',
    customerPhoneSecondary: '',
    zoneId: '',
    cityId: '',
    shippingArea: '',
    shippingAddress: '',
    deliveryInstructions: '',
    notes: '',
  })

  useEffect(() => {
    setItems(readStoreCart())
    fetch('/api/store/delivery-zones')
      .then((r) => r.json())
      .then((d) => setZones(d.zones || []))
  }, [])

  const selectedZone = zones.find((z) => z.id === form.zoneId)
  const selectedCity = selectedZone?.cities.find((c) => c.id === form.cityId)

  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0)
  const shippingCost = selectedCity?.rate ?? selectedZone?.rate ?? 0
  const total = subtotal + shippingCost

  const labels = useMemo(() => {
    if (locale === 'ar') {
      return {
        title: 'إتمام الطلب',
        name: 'الاسم الكامل',
        phone: 'رقم الهاتف',
        phone2: 'هاتف إضافي (اختياري)',
        zone: 'منطقة التوصيل',
        city: 'المدينة',
        area: 'المنطقة / الحي (اختياري)',
        address: 'العنوان',
        instructions: 'تعليمات التوصيل (اختياري)',
        submit: 'تأكيد الطلب — الدفع نقداً عند الاستلام',
        empty: 'السلة فارغة. أضف منتجات من المتجر أولاً.',
      }
    }
    if (locale === 'he') {
      return {
        title: 'השלמת הזמנה',
        name: 'שם מלא',
        phone: 'טלפון',
        phone2: 'טלפון נוסף (אופציונלי)',
        zone: 'אזור משלוח',
        city: 'עיר',
        area: 'אזור / שכונה (אופציונלי)',
        address: 'כתובת',
        instructions: 'הוראות משלוח (אופציונלי)',
        submit: 'אישור הזמנה — תשלום במזומן בעת המסירה',
        empty: 'העגלה ריקה.',
      }
    }
    return {
      title: 'Checkout',
      name: 'Full name',
      phone: 'Phone',
      phone2: 'Second phone (optional)',
      zone: 'Delivery zone',
      city: 'City',
      area: 'Area / neighborhood (optional)',
      address: 'Address',
      instructions: 'Delivery instructions (optional)',
      submit: 'Place order — cash on delivery',
      empty: 'Your cart is empty.',
    }
  }, [locale])

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (items.length === 0) {
      setError(labels.empty)
      return
    }
    if (!selectedZone || !selectedCity) {
      setError(locale === 'ar' ? 'اختر المنطقة والمدينة' : 'Select zone and city')
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: form.customerName,
          customerPhone: form.customerPhone,
          customerPhoneSecondary: form.customerPhoneSecondary || null,
          shippingAddress: form.shippingAddress,
          shippingCity:
            locale === 'ar'
              ? selectedCity.nameAr
              : locale === 'he'
                ? selectedCity.nameHe
                : selectedCity.nameEn,
          shippingArea: form.shippingArea || null,
          shippingZone: localizedZoneName(selectedZone, locale),
          deliveryInstructions: form.deliveryInstructions || null,
          notes: form.notes || null,
          shippingCost,
          items: items.map((i) => ({
            productId: i.productId,
            variantId: i.variantId,
            nameAr: i.nameAr,
            nameEn: i.nameEn,
            nameHe: i.nameHe,
            size: i.size,
            color: i.color,
            price: i.price,
            quantity: i.quantity,
          })),
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Order failed')
      localStorage.removeItem('abolila-store-cart')
      router.push(
        `/${locale}/order-confirmation?orderNumber=${encodeURIComponent(data.order.orderNumber)}`
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Order failed')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="mx-auto max-w-lg p-6" dir={isRtl ? 'rtl' : 'ltr'}>
      <p className="mb-2 text-center text-2xl font-bold">أبوليلى</p>
      <h1 className="mb-6 text-xl font-semibold">{labels.title}</h1>

      {items.length === 0 ? (
        <p className="text-muted-foreground">{labels.empty}</p>
      ) : (
        <>
          <ul className="mb-4 space-y-2 border-b pb-4 text-sm">
            {items.map((i, idx) => (
              <li key={idx} className="flex justify-between">
                <span>
                  {locale === 'ar' ? i.nameAr : i.nameEn} ×{i.quantity}
                </span>
                <span>{formatPrice(i.price * i.quantity, locale)}</span>
              </li>
            ))}
            <li className="flex justify-between font-semibold">
              <span>Total</span>
              <span>{formatPrice(total, locale)}</span>
            </li>
          </ul>

          <p className="mb-4 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm leading-relaxed">
            {codNotice(locale)}
          </p>

          <form onSubmit={onSubmit} className="space-y-3">
            <Field label={labels.name}>
              <input
                required
                className="w-full rounded border px-3 py-2"
                value={form.customerName}
                onChange={(e) => setForm({ ...form, customerName: e.target.value })}
              />
            </Field>
            <Field label={labels.phone}>
              <input
                required
                className="w-full rounded border px-3 py-2"
                value={form.customerPhone}
                onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
              />
            </Field>
            <Field label={labels.phone2}>
              <input
                className="w-full rounded border px-3 py-2"
                value={form.customerPhoneSecondary}
                onChange={(e) => setForm({ ...form, customerPhoneSecondary: e.target.value })}
              />
            </Field>
            <Field label={labels.zone}>
              <select
                required
                className="w-full rounded border px-3 py-2"
                value={form.zoneId}
                onChange={(e) =>
                  setForm({ ...form, zoneId: e.target.value, cityId: '' })
                }
              >
                <option value="" />
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {localizedZoneName(z, locale)} — {formatPrice(z.rate, locale)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={labels.city}>
              <select
                required
                disabled={!selectedZone}
                className="w-full rounded border px-3 py-2"
                value={form.cityId}
                onChange={(e) => setForm({ ...form, cityId: e.target.value })}
              >
                <option value="" />
                {selectedZone?.cities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {locale === 'ar' ? c.nameAr : locale === 'he' ? c.nameHe : c.nameEn}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={labels.area}>
              <input
                className="w-full rounded border px-3 py-2"
                value={form.shippingArea}
                onChange={(e) => setForm({ ...form, shippingArea: e.target.value })}
              />
            </Field>
            <Field label={labels.address}>
              <textarea
                required
                className="w-full rounded border px-3 py-2"
                rows={2}
                value={form.shippingAddress}
                onChange={(e) => setForm({ ...form, shippingAddress: e.target.value })}
              />
            </Field>
            <Field label={labels.instructions}>
              <textarea
                className="w-full rounded border px-3 py-2"
                rows={2}
                value={form.deliveryInstructions}
                onChange={(e) =>
                  setForm({ ...form, deliveryInstructions: e.target.value })
                }
              />
            </Field>

            {error && <p className="text-sm text-red-600">{error}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-md bg-black py-3 text-sm font-medium text-white disabled:opacity-50"
            >
              {submitting ? '…' : labels.submit}
            </button>
          </form>
        </>
      )}
    </main>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium">{label}</span>
      {children}
    </label>
  )
}