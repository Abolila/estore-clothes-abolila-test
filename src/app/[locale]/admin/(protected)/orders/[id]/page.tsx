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
import { getTranslations } from 'next-intl/server'
import { prisma } from '@/lib/db'
import { formatPrice, formatDate, ORDER_STATUSES } from '@/lib/utils'
import { Card, CardHeader, CardTitle, CardContent, Badge, Button } from '@/components/admin/ui'
import { OrderStatusButtons } from './OrderStatusButtons'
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
  params: { locale: string; id: string }
}

async function getOrder(id: string) {
  return prisma.order.findUnique({
    where: { id },
    include: {
      items: {
        include: {
          product: {
            include: {
              images: { orderBy: { sortOrder: 'asc' } },
            },
          },
          variant: true,
        },
      },
      statusHistory: {
        orderBy: { createdAt: 'desc' },
      },
      user: {
        select: { id: true, name: true, email: true, phone: true },
      },
      cashCollection: true,
      deliveryCompanyRef: true,
    },
  })
}

export default async function OrderDetailPage({
  params: { locale, id },
}: OrderDetailPageProps) {
  const order = await getOrder(id)

  if (!order) {
    notFound()
  }

  const t = await getTranslations('orders')

  return (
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
                {ORDER_STATUSES[order.status as keyof typeof ORDER_STATUSES]?.label || order.status}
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
              {t('printReceipt')}
            </Button>
          </Link>
          <Link href={`/${locale}/admin/orders/${id}/print?doc=label`}>
            <Button variant="outline" leftIcon={<Truck className="h-4 w-4" />}>
              {t('printCourierLabel')}
            </Button>
          </Link>
          <Link href={`/${locale}/admin/orders/${id}/print`}>
            <Button variant="outline" leftIcon={<Printer className="h-4 w-4" />}>
              {t('printSlip')}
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
              <CardTitle>{t('items')}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {order.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-4 rounded-lg border p-3"
                  >
                    <div className="h-16 w-16 overflow-hidden rounded bg-muted">
                      {item.product?.images[0] ? (
                        <Image
                          src={item.product.images[0].url}
                          alt={item.nameEn}
                          width={64}
                          height={64}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
                          No image
                        </div>
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium">{item.nameEn}</p>
                      <p className="text-sm text-muted-foreground">{item.nameAr}</p>
                      <div className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
                        {item.size && <span>Size: {item.size}</span>}
                        {item.color && <span>Color: {item.color}</span>}
                      </div>
                    </div>
                    <div className="text-end">
                      <p className="font-medium">
                        {formatPrice(item.price, locale)} × {item.quantity}
                      </p>
                      <p className="text-lg font-bold">
                        {formatPrice(item.total, locale)}
                      </p>
                    </div>
                  </div>
                ))}

                {/* Totals */}
                <div className="border-t pt-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>{t('subtotal')}</span>
                    <span>{formatPrice(order.subtotal, locale)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>{t('shipping')}</span>
                    <span>{formatPrice(order.shippingCost, locale)}</span>
                  </div>
                  {order.discount > 0 && (
                    <div className="flex justify-between text-sm text-green-600">
                      <span>{t('discount')}</span>
                      <span>-{formatPrice(order.discount, locale)}</span>
                    </div>
                  )}
                  {order.tax > 0 && (
                    <div className="flex justify-between text-sm">
                      <span>{t('tax')}</span>
                      <span>{formatPrice(order.tax, locale)}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t pt-2 text-lg font-bold">
                    <span>{t('total')}</span>
                    <span>{formatPrice(order.total, locale)}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Order Timeline */}
          <Card>
            <CardHeader>
              <CardTitle>{t('timeline')}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {order.statusHistory.map((entry, index) => (
                  <div key={entry.id} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div
                        className={`h-3 w-3 rounded-full ${
                          index === 0 ? 'bg-primary' : 'bg-muted'
                        }`}
                      />
                      {index < order.statusHistory.length - 1 && (
                        <div className="w-px flex-1 bg-muted" />
                      )}
                    </div>
                    <div className="pb-4">
                      <p className="font-medium">
                        {ORDER_STATUSES[entry.status as keyof typeof ORDER_STATUSES]?.label || entry.status}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {formatDate(entry.createdAt, locale)}
                      </p>
                      {entry.note && (
                        <p className="mt-1 text-sm">{entry.note}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Customer Info */}
          <Card>
            <CardHeader>
              <CardTitle>{t('customer')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="font-medium">{order.customerName}</p>
              <div className="flex items-center gap-2 text-sm">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <a href={`tel:${order.customerPhone}`} className="hover:text-primary">
                  {order.customerPhone}
                </a>
              </div>
              {order.customerPhoneSecondary && (
                <div className="flex items-center gap-2 text-sm">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span>{order.customerPhoneSecondary}</span>
                </div>
              )}
              {order.customerEmail && (
                <div className="flex items-center gap-2 text-sm">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <a href={`mailto:${order.customerEmail}`} className="hover:text-primary">
                    {order.customerEmail}
                  </a>
                </div>
              )}
              <div className="flex items-start gap-2 text-sm">
                <MapPin className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                <div>
                  <p>{order.shippingAddress}</p>
                  {order.shippingArea && (
                    <p className="text-muted-foreground">{order.shippingArea}</p>
                  )}
                  <p className="text-muted-foreground">
                    {order.shippingCity}
                    {order.shippingZone && `, ${order.shippingZone}`}
                  </p>
                  {order.deliveryInstructions && (
                    <p className="mt-2 text-sm">{order.deliveryInstructions}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Delivery Info */}
          <Card>
            <CardHeader>
              <CardTitle>Delivery</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {order.deliveryCompany && (
                <div className="flex items-center gap-2 text-sm">
                  <Truck className="h-4 w-4 text-muted-foreground" />
                  <span>{order.deliveryCompany}</span>
                </div>
              )}
              {order.trackingNumber && (
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-muted-foreground">Tracking:</span>
                  <span className="font-mono">{order.trackingNumber}</span>
                </div>
              )}
              {order.expectedDeliveryDate && (
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span>Expected: {formatDate(order.expectedDeliveryDate, locale)}</span>
                </div>
              )}
              {order.sentToDeliveryAt && (
                <div className="flex items-center gap-2 text-sm">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span>Sent: {formatDate(order.sentToDeliveryAt, locale)}</span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Payment Info */}
          <Card>
            <CardHeader>
              <CardTitle>Payment</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Method</span>
                <span>{order.paymentMethod}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Status</span>
                <Badge
                  variant={order.paymentStatus === 'PAID' ? 'success' : 'warning'}
                >
                  {order.paymentStatus}
                </Badge>
              </div>
              {order.cashCollection && (
                <p className="text-sm text-green-700">
                  Cash recorded: {formatPrice(order.cashCollection.amount, locale)} (
                  {formatDate(order.cashCollection.collectedAt, locale)})
                </p>
              )}
              {order.returnReason && (
                <p className="text-sm">
                  <span className="text-muted-foreground">{t('returnReason')}: </span>
                  {order.returnReason}
                </p>
              )}
              {order.failedDeliveryReason && (
                <p className="text-sm">
                  <span className="text-muted-foreground">{t('failedDeliveryReason')}: </span>
                  {order.failedDeliveryReason}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Notes */}
          {(order.notes || order.internalNotes) && (
            <Card>
              <CardHeader>
                <CardTitle>{t('notes')}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {order.notes && (
                  <div>
                    <p className="text-xs text-muted-foreground">Customer Note</p>
                    <p className="text-sm">{order.notes}</p>
                  </div>
                )}
                {order.internalNotes && (
                  <div>
                    <p className="text-xs text-muted-foreground">Internal Note</p>
                    <p className="text-sm">{order.internalNotes}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
