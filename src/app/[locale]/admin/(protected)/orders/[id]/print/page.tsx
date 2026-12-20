/**
 * @fileoverview Delivery slip print page
 * 
 * Features:
 * - A5 paper format
 * - 80mm thermal format
 * - QR code with order number
 * - Clean printable layout
 * 
 * @module app/[locale]/admin/orders/[id]/print/page
 */

// @ts-nocheck
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/db'
import { DeliverySlip } from './DeliverySlip'
import { CustomerReceipt } from './CustomerReceipt'
import { CourierLabel } from './CourierLabel'
import { placeLabel } from '@/lib/admin-copy'

interface PrintPageProps {
  params: Promise<{ locale: string; id: string }>
  searchParams: Promise<{ format?: 'a5' | 'thermal'; doc?: 'slip' | 'receipt' | 'label' }>
}

function localizedPlace(value: unknown, locale: string): string {
  if (typeof value !== 'string' || !value.trim()) return ''
  const label = placeLabel(value, locale)
  return label === '—' ? value.trim() : label
}

function formatShippingAddress(addr: unknown, locale: string): string {
  if (typeof addr === 'string') {
    return addr
      .split(',')
      .map((part) => localizedPlace(part, locale) || part.trim())
      .filter(Boolean)
      .join(', ') || '—'
  }
  if (addr && typeof addr === 'object') {
    const a = addr as Record<string, unknown>
    const street = typeof a.street === 'string' ? a.street.trim() : ''
    const area = typeof a.area === 'string' ? a.area.trim() : ''
    return [
      street,
      localizedPlace(a.city, locale),
      area,
    ].filter(Boolean).join(', ') || '—'
  }
  return '—'
}

function toPrintOrder(order: NonNullable<Awaited<ReturnType<typeof getOrder>>>, locale: string) {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    customerName: order.customerName ?? '—',
    customerPhone: order.phone,
    customerPhoneSecondary: null,
    shippingAddress: formatShippingAddress(order.shippingAddress, locale),
    shippingCity: localizedPlace(order.shippingCity, locale) || order.shippingCity || '',
    shippingArea: order.shippingArea ?? null,
    deliveryInstructions: order.notes ?? null,
    deliveryCompany: order.deliveryCompany ?? null,
    trackingNumber: order.trackingNumber ?? null,
    subtotal: Number(order.subtotal),
    shippingCost: Number(order.shipping),
    tax: Number(order.taxAmount),
    discount: Number(order.discount),
    total: Number(order.total),
    paymentMethod: order.paymentMethod,
    createdAt: order.createdAt,
    items: order.items.map((item) => {
      const tr =
        item.variant?.product?.translations?.find((t) => t.locale === locale) ||
        item.variant?.product?.translations?.[0]
      const name = tr?.name ?? (locale === 'ar' ? 'منتج' : locale === 'he' ? 'מוצר' : 'Product')
      return {
        nameEn: name,
        nameAr: name,
        size: item.variant?.size ?? null,
        color: item.variant?.color ?? null,
        quantity: item.quantity,
        price: Number(item.price),
      }
    }),
  }
}

async function getOrder(id: string) {
  return prisma.order.findUnique({
    where: { id },
    include: {
      items: {
        include: {
          variant: {
            include: {
              product: { include: { translations: true, images: true } },
            },
          },
        },
      },
    },
  })
}

async function getStoreSettings() {
  const settings = await prisma.storeSetting.findMany({
    where: {
      key: {
        in: [
          "store_name",
          "store_name_ar",
          "store_name_he",
          "store_phone",
          "store_address",
        ],
      },
    },
  })
  const result: Record<string, string> = {}
  settings.forEach((s) => {
    result[s.key] = s.value
  })
  return result
}

export default async function PrintPage({ params, searchParams }: PrintPageProps) {
  const { locale, id } = await params
  const sp = await searchParams
  const [order, storeSettings] = await Promise.all([
    getOrder(id),
    getStoreSettings(),
  ])

  if (!order) {
    notFound()
  }

  const format = sp.format || 'a5'
  const doc = sp.doc || 'slip'
  const printable = toPrintOrder(order, locale)

  if (doc === 'receipt') {
    return (
      <CustomerReceipt
        order={printable}
        storeSettings={storeSettings}
        format={format}
        locale={locale}
      />
    )
  }

  if (doc === 'label') {
    return (
      <CourierLabel
        order={printable}
        storeSettings={storeSettings}
        format={format}
        locale={locale}
      />
    )
  }

  return (
    <DeliverySlip
      order={printable}
      storeSettings={storeSettings}
      format={format}
      locale={locale}
    />
  )
}
