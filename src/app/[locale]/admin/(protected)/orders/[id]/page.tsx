// @ts-nocheck — mixed merge order detail; runtime uses Prisma Order schema.
/**
 * @fileoverview Order detail page
 * 
 * Features:
 * - Order information display
 * - Status change buttons
 * - Order timeline
 * - Print delivery slip
 * - Internal notes
 * 
 * @module app/[locale]/admin/orders/[id]/page
 */

import { notFound } from 'next/navigation'
import { prisma } from '@/lib/db'
import { formatPrice, formatDate } from '@/lib/utils'
import { adminCopy, colorLabel, orderStatusLabel, placeLabel } from '@/lib/admin-copy'
import { distinctArea, streetFromAddress } from '@/lib/format-address'
import { Card, CardHeader, CardTitle, CardContent, Badge, Button } from '@/components/admin/ui'
import { OrderStatusButtons } from './OrderStatusButtons'
import { OrderInvoiceAdjust } from '@/components/admin/orders/OrderInvoiceAdjust'
import { AdminPageGate } from '@/components/admin/AdminPageGate'
import { sessionHasPermission } from '@/lib/auth'
import Image from 'next/image'
import Link from 'next/link'
import {
  ArrowLeft,
  Printer,
  FileText,
  Phone,
  Mail,
  MapPin,
  Truck,
  Calendar,
  Clock,
} from 'lucide-react'

interface OrderDetailPageProps {
  params: Promise<{ locale: string; id: string }>
}

function orderLabels(locale: string) {
  if (locale === 'ar') {
    return {
      printReceipt: 'طباعة إيصال',
      printCourierLabel: 'ملصق شحن',
      printSlip: 'إيصال التجهيز',
      items: 'المنتجات',
      subtotal: 'المجموع',
      shipping: 'التوصيل',
      discount: 'خصم',
      tax: 'الضريبة',
      total: 'الإجمالي',
      timeline: 'الجدول الزمني',
      customer: 'العميل',
      notes: 'ملاحظات',
      size: 'المقاس',
      color: 'اللون',
    }
  }
  if (locale === 'he') {
    return {
      printReceipt: 'הדפס קבלה',
      printCourierLabel: 'מדבקת משלוח',
      printSlip: 'תלוש הכנה',
      items: 'פריטים',
      subtotal: 'סכום ביניים',
      shipping: 'משלוח',
      discount: 'הנחה',
      tax: 'מס',
      total: 'סה״כ',
      timeline: 'ציר זמן',
      customer: 'לקוח',
      notes: 'הערות',
      size: 'מידה',
      color: 'צבע',
    }
  }
  return {
    printReceipt: 'Print receipt',
    printCourierLabel: 'Courier label',
    printSlip: 'Preparation slip',
    items: 'Items',
    subtotal: 'Subtotal',
    shipping: 'Delivery',
    discount: 'Discount',
    tax: 'Tax',
    total: 'Total',
    timeline: 'Timeline',
    customer: 'Customer',
    notes: 'Notes',
    size: 'Size',
    color: 'Color',
  }
}

function localizedPlace(value: unknown, locale: string): string {
  if (typeof value !== 'string' || !value.trim()) return ''
  const label = placeLabel(value, locale)
  return label === '—' ? '' : label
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
    const area = distinctArea(typeof a.area === 'string' ? a.area : '', street)
    const city = localizedPlace(a.city, locale)
    const zone = localizedPlace(a.zone ?? a.zoneSlug, locale)
    return [street, city, area, zone]
      .filter((part, index, parts) => part && parts.findIndex((item) => item.toLowerCase() === part.toLowerCase()) === index)
      .join(', ') || '—'
  }
  return '—'
}

function itemName(
  item: {
    variant?: {
      size?: string | null
      color?: string | null
      product?: { translations?: { locale: string; name: string }[] }
    }
  },
  locale: string,
) {
  const tr =
    item.variant?.product?.translations?.find((x) => x.locale === locale) ||
    item.variant?.product?.translations?.[0]
  return tr?.name ?? 'Product'
}

async function getOrder(id: string) {
  return prisma.order.findUnique({
    where: { id },
    include: {
      items: {
        include: {
          variant: {
            include: {
              product: {
                include: {
                  translations: true,
                  images: { orderBy: { sortOrder: 'asc' } },
                },
              },
            },
          },
        },
      },
      customer: {
        select: { id: true, name: true, email: true, phone: true },
      },
    },
  })
}

export default async function OrderDetailPage({ params }: OrderDetailPageProps) {
  const { locale, id } = await params
  if (!(await sessionHasPermission('orders.view'))) {
    return <AdminPageGate locale={locale} route="orders">{null}</AdminPageGate>
  }

  const order = await getOrder(id)

  if (!order) {
    notFound()
  }

  const t = orderLabels(locale)

  return (
    <AdminPageGate locale={locale} route="orders">
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href={`/${locale}/admin/orders`}>
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold">{order.orderNumber}</h1>
                <Badge
                  variant={order.status.toLowerCase() as 'default'}
                className="text-sm"
              >
                {orderStatusLabel(order.status, locale)}
              </Badge>
            </div>
            <p className="text-muted-foreground">
              {formatDate(order.createdAt, locale)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/${locale}/admin/orders/${id}/print?doc=receipt`}>
            <Button variant="outline" leftIcon={<FileText className="h-4 w-4" />}>
              {t.printReceipt}
            </Button>
          </Link>
          <Link href={`/${locale}/admin/orders/${id}/print?doc=label`}>
            <Button variant="outline" leftIcon={<Truck className="h-4 w-4" />}>
              {t.printCourierLabel}
            </Button>
          </Link>
          <Link href={`/${locale}/admin/orders/${id}/print`}>
            <Button variant="outline" leftIcon={<Printer className="h-4 w-4" />}>
              {t.printSlip}
            </Button>
          </Link>
        </div>
      </div>

      {/* Status Actions */}
      <OrderStatusButtons orderId={id} currentStatus={order.status} locale={locale} />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Order Items */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{t.items}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {order.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-start"
                  >
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded bg-muted">
                      {item.variant?.product?.images[0] ? (
                        <Image
                          src={item.variant.product.images[0].url}
                          alt={itemName(item, locale)}
                          width={64}
                          height={64}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
                          {adminCopy(locale).noImage}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium break-words">{itemName(item, locale)}</p>
                      <div className="mt-2 space-y-1 text-sm">
                        {item.variant?.size && (
                          <p>
                            <span className="text-muted-foreground">{t.size}: </span>
                            <span className="font-medium" dir="ltr">{item.variant.size}</span>
                          </p>
                        )}
                        {item.variant?.color && (
                          <p>
                            <span className="text-muted-foreground">{t.color}: </span>
                            <span className="font-medium">{colorLabel(item.variant.color, locale)}</span>
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="text-start sm:text-end">
                      <p className="font-medium">
                        {formatPrice(item.price, locale)} × {item.quantity}
                      </p>
                      <p className="text-lg font-bold">
                        {formatPrice(Number(item.price) * item.quantity, locale)}
                      </p>
                    </div>
                  </div>
                ))}

                {/* Totals */}
                <div className="border-t pt-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>{t.subtotal}</span>
                    <span>{formatPrice(order.subtotal, locale)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>{t.shipping}</span>
                    <span>{formatPrice(Number(order.shipping), locale)}</span>
                  </div>
                  {order.discount > 0 && (
                    <div className="flex justify-between text-sm text-green-600">
                      <span>{t.discount}</span>
                      <span>-{formatPrice(order.discount, locale)}</span>
                    </div>
                  )}
                  {Number(order.taxAmount) > 0 && (
                    <div className="flex justify-between text-sm">
                      <span>{t.tax}</span>
                      <span>{formatPrice(order.taxAmount, locale)}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t pt-2 text-lg font-bold">
                    <span>{t.total}</span>
                    <span>{formatPrice(order.total, locale)}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <OrderInvoiceAdjust
            orderId={order.id}
            locale={locale}
            initial={{
              subtotal: Number(order.subtotal),
              discount: Number(order.discount),
              shipping: Number(order.shipping),
              giftWrap: Number(order.giftWrap),
              taxAmount: Number(order.taxAmount),
              total: Number(order.total),
              deliveryFeeNote: order.deliveryFeeNote,
            }}
          />

          <Card>
            <CardHeader>
              <CardTitle>{t.timeline}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                {orderStatusLabel(order.status, locale)}{' '}
                · {formatDate(order.createdAt, locale)}
              </p>
              <p className="mt-2 text-sm">
                {locale === 'ar'
                  ? 'الدفع: نقداً عند الاستلام (أبوليلى)'
                  : locale === 'he'
                    ? 'תשלום: מזומן במסירה (אבוליילי)'
                    : 'Payment: Cash on delivery (AboLila)'}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Customer Info */}
          <Card>
            <CardHeader>
              <CardTitle>{t.customer}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="font-medium">{order.customerName || order.customer?.name || '—'}</p>
              <div className="flex items-center gap-2 text-sm">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <a href={`tel:${order.phone}`} className="hover:text-primary" dir="ltr">
                  {order.phone}
                </a>
              </div>
              {order.customer?.email && (
                <div className="flex items-center gap-2 text-sm">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <a href={`mailto:${order.customer.email}`} className="hover:text-primary">
                    {order.customer.email}
                  </a>
                </div>
              )}
              <div className="flex items-start gap-2 text-sm">
                <MapPin className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                <div>
                  <p>{formatShippingAddress(order.shippingAddress, locale)}</p>
                  {distinctArea(order.shippingArea, streetFromAddress(order.shippingAddress)) && (
                    <p className="text-muted-foreground">{localizedPlace(order.shippingArea, locale) || order.shippingArea}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Delivery Info */}
          <Card>
            <CardHeader>
              <CardTitle>{locale === 'ar' ? 'التوصيل' : locale === 'he' ? 'משלוח' : 'Delivery'}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2 text-sm">
                <Truck className="h-4 w-4 text-muted-foreground" />
                <span>
                  {order.shippingZone
                    ? placeLabel(order.shippingZone, locale)
                    : (locale === 'ar' ? 'منطقة التوصيل' : locale === 'he' ? 'אזור משלוח' : 'Delivery zone')}
                </span>
              </div>
              {order.deliveryFeeNote && (
                <p className="text-sm text-muted-foreground">{order.deliveryFeeNote}</p>
              )}
            </CardContent>
          </Card>

          {/* Payment Info */}
          <Card>
            <CardHeader>
              <CardTitle>{locale === 'ar' ? 'الدفع' : locale === 'he' ? 'תשלום' : 'Payment'}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">{locale === 'ar' ? 'الطريقة' : locale === 'he' ? 'אמצעי' : 'Method'}</span>
                <span>{order.paymentMethod === 'COD' ? adminCopy(locale).cod : order.paymentMethod}</span>
              </div>
              <Badge variant="success">{adminCopy(locale).cod}</Badge>
            </CardContent>
          </Card>

          {/* Notes */}
          {order.notes && (
            <Card>
              <CardHeader>
                <CardTitle>{t.notes}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm">{order.notes}</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
    </AdminPageGate>
  )
}
