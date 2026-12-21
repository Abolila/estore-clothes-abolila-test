/**
 * @fileoverview Orders table component with quick actions
 * 
 * @module app/[locale]/admin/orders/OrdersTable
 */

'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import {
  Search,
  Eye,
  Printer,
  ChevronRight,
  ChevronLeft,
  Phone,
  MapPin,
} from 'lucide-react'
import { Button, Input, Badge } from '@/components/admin/ui'
import { formatPrice, formatDate } from '@/lib/utils'
import { adminCopy, fillCopy, itemCountLabel, orderStatusLabel, placeLabel } from '@/lib/admin-copy'

function normalizeAdminDate(value: string): string {
  const trimmed = value.trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed
  const match = trimmed.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/)
  if (!match) return ''
  const [, day, month, year] = match
  return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
}

interface Order {
  id: string
  orderNumber: string
  status: string
  customerName: string
  customerPhone: string
  shippingCity: string
  total: number
  paymentMethod: string
  createdAt: Date | string
  items: Array<{
    id: string
    nameEn: string
    quantity: number
    product?: {
      images: Array<{ url: string }>
    } | null
  }>
}

interface OrdersTableProps {
  orders: Order[]
  locale: string
  currentStatus: string
  searchQuery: string
  page: number
  totalPages: number
}

export function OrdersTable({
  orders,
  locale,
  currentStatus,
  searchQuery,
  page,
  totalPages,
}: OrdersTableProps) {
  const [search, setSearch] = useState(searchQuery)
  const [isPending, startTransition] = useTransition()

  const router = useRouter()
  const copy = adminCopy(locale)

  const handleSearch = () => {
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    if (currentStatus !== 'ALL') params.set('status', currentStatus)
    router.push(`/${locale}/admin/orders?${params}`)
  }

  const handleQuickStatusChange = async (orderId: string, newStatus: string) => {
    try {
      const response = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      })
      if (response.ok) {
        startTransition(() => {
          router.refresh()
        })
      }
    } catch (error) {
      console.error('Status update failed:', error)
    }
  }

  const getNextStatus = (currentStatus: string): string | null => {
    const workflow: Record<string, string> = {
      PENDING: 'CONFIRMED',
      NEW: 'CONFIRMED',
      CONFIRMED: 'PREPARING',
      PREPARING: 'OUT_FOR_DELIVERY',
      PROCESSING: 'PREPARING',
      OUT_FOR_DELIVERY: 'DELIVERED',
      SHIPPED: 'DELIVERED',
    }
    return workflow[currentStatus] || null
  }

  const getStatusBadgeVariant = (status: string) => {
    const variants: Record<string, string> = {
      PENDING: 'warning',
      CONFIRMED: 'info',
      PROCESSING: 'secondary',
      SHIPPED: 'default',
      DELIVERED: 'success',
      CANCELLED: 'error',
    }
    return variants[status] || 'default'
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex flex-1 items-center gap-2">
          <Input
            placeholder={copy.searchOrders}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            leftIcon={<Search className="h-4 w-4" />}
            className="max-w-xs"
          />
          <Button variant="outline" onClick={handleSearch}>
            {copy.search}
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">{copy.dateFrom}</span>
            <Input
              type="text"
              inputMode="numeric"
              placeholder={copy.datePlaceholder}
              lang={locale}
              className="w-36"
              onBlur={(e) => {
                const value = normalizeAdminDate(e.target.value)
                const params = new URLSearchParams()
                if (search) params.set('search', search)
                if (currentStatus !== 'ALL') params.set('status', currentStatus)
                if (value) params.set('dateFrom', value)
                router.push(`/${locale}/admin/orders?${params}`)
              }}
            />
          </label>
          <span className="text-muted-foreground">{copy.dateTo}</span>
          <label className="flex items-center gap-2 text-sm">
            <Input
              type="text"
              inputMode="numeric"
              placeholder={copy.datePlaceholder}
              lang={locale}
              className="w-36"
              onBlur={(e) => {
                const value = normalizeAdminDate(e.target.value)
                const params = new URLSearchParams()
                if (search) params.set('search', search)
                if (currentStatus !== 'ALL') params.set('status', currentStatus)
                if (value) params.set('dateTo', value)
                router.push(`/${locale}/admin/orders?${params}`)
              }}
            />
          </label>
        </div>
      </div>

      {/* Orders List */}
      <div className="space-y-3">
        {orders.length === 0 ? (
          <div className="rounded-lg border p-8 text-center text-muted-foreground">
            {copy.noOrders}
          </div>
        ) : (
          orders.map((order) => {
            const nextStatus = getNextStatus(order.status)
            const itemCount = order.items.reduce((sum, i) => sum + i.quantity, 0)

            return (
              <div
                key={order.id}
                className="rounded-lg border bg-card p-4 hover:shadow-md transition-shadow"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  {/* Order Info */}
                  <div className="flex items-start gap-4">
                    {/* Product thumbnails */}
                    <div className="flex -space-x-2">
                      {order.items.slice(0, 3).map((item, i) => (
                        <div
                          key={item.id}
                          className="h-12 w-12 overflow-hidden rounded-lg border-2 border-background bg-muted"
                          style={{ zIndex: 3 - i }}
                        >
                          {item.product?.images[0] ? (
                            <Image
                              src={item.product.images[0].url}
                              alt={item.nameEn}
                              width={48}
                              height={48}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-xs">
                              {itemCount}
                            </div>
                          )}
                        </div>
                      ))}
                      {order.items.length > 3 && (
                        <div className="flex h-12 w-12 items-center justify-center rounded-lg border-2 border-background bg-muted text-sm font-medium">
                          +{order.items.length - 3}
                        </div>
                      )}
                    </div>

                    {/* Order details */}
                    <div>
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/${locale}/admin/orders/${order.id}`}
                          className="inline-flex min-h-11 items-center font-semibold hover:text-primary"
                        >
                          {order.orderNumber}
                        </Link>
                        <Badge variant={getStatusBadgeVariant(order.status) as 'default' | 'secondary' | 'destructive' | 'success' | 'warning' | 'info'}>
                          {orderStatusLabel(order.status, locale)}
                        </Badge>
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {formatDate(order.createdAt, locale)} • {itemCountLabel(itemCount, locale)}
                      </p>
                    </div>
                  </div>

                  {/* Customer Info */}
                  <div className="text-sm">
                    <p className="font-medium">{order.customerName}</p>
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <Phone className="h-3 w-3" />
                      <span dir="ltr" className="inline-block [unicode-bidi:isolate]">
                        {order.customerPhone}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <MapPin className="h-3 w-3" />
                      {placeLabel(order.shippingCity, locale)}
                    </div>
                  </div>

                  {/* Total & Actions */}
                  <div className="flex flex-col items-end gap-2">
                    <div className="text-end">
                      <p className="text-lg font-bold">
                        {formatPrice(order.total, locale)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {order.paymentMethod === 'COD' ? copy.cod : order.paymentMethod}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {nextStatus && (
                        <Button
                          size="sm"
                          onClick={() => handleQuickStatusChange(order.id, nextStatus)}
                          disabled={isPending}
                        >
                          → {orderStatusLabel(nextStatus, locale)}
                        </Button>
                      )}
                      <Link href={`/${locale}/admin/orders/${order.id}`}>
                        <Button variant="outline" size="sm">
                          <Eye className="h-4 w-4" />
                        </Button>
                      </Link>
                      <Link href={`/${locale}/admin/orders/${order.id}/print`}>
                        <Button variant="outline" size="sm">
                          <Printer className="h-4 w-4" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {fillCopy(copy.pageOf, { page, total: totalPages })}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              disabled={page <= 1}
              onClick={() => {
                const params = new URLSearchParams()
                if (search) params.set('search', search)
                if (currentStatus !== 'ALL') params.set('status', currentStatus)
                params.set('page', String(page - 1))
                router.push(`/${locale}/admin/orders?${params}`)
              }}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              disabled={page >= totalPages}
              onClick={() => {
                const params = new URLSearchParams()
                if (search) params.set('search', search)
                if (currentStatus !== 'ALL') params.set('status', currentStatus)
                params.set('page', String(page + 1))
                router.push(`/${locale}/admin/orders?${params}`)
              }}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
