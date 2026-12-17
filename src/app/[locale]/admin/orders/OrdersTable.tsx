/**
 * @fileoverview Orders table component with quick actions
 * 
 * @module app/[locale]/admin/orders/OrdersTable
 */

'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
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
import { formatPrice, formatDate, ORDER_STATUSES } from '@/lib/utils'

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
  const t = useTranslations('orders')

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
      NEW: 'CONFIRMED',
      CONFIRMED: 'PREPARING',
      PREPARING: 'OUT_FOR_DELIVERY',
      OUT_FOR_DELIVERY: 'DELIVERED',
    }
    return workflow[currentStatus] || null
  }

  const getStatusBadgeVariant = (status: string) => {
    const variants: Record<string, string> = {
      NEW: 'new',
      CONFIRMED: 'confirmed',
      PREPARING: 'preparing',
      OUT_FOR_DELIVERY: 'outForDelivery',
      DELIVERED: 'delivered',
      CANCELLED: 'cancelled',
      RETURNED: 'returned',
    }
    return variants[status] || 'default'
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex flex-1 items-center gap-2">
          <Input
            placeholder={t('searchOrders')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            leftIcon={<Search className="h-4 w-4" />}
            className="max-w-xs"
          />
          <Button variant="outline" onClick={handleSearch}>
            Search
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <Input
            type="date"
            className="w-40"
            onChange={(e) => {
              const params = new URLSearchParams()
              if (search) params.set('search', search)
              if (currentStatus !== 'ALL') params.set('status', currentStatus)
              if (e.target.value) params.set('dateFrom', e.target.value)
              router.push(`/${locale}/admin/orders?${params}`)
            }}
          />
          <span className="text-muted-foreground">to</span>
          <Input
            type="date"
            className="w-40"
            onChange={(e) => {
              const params = new URLSearchParams()
              if (search) params.set('search', search)
              if (currentStatus !== 'ALL') params.set('status', currentStatus)
              if (e.target.value) params.set('dateTo', e.target.value)
              router.push(`/${locale}/admin/orders?${params}`)
            }}
          />
        </div>
      </div>

      {/* Orders List */}
      <div className="space-y-3">
        {orders.length === 0 ? (
          <div className="rounded-lg border p-8 text-center text-muted-foreground">
            No orders found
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
                          className="font-semibold hover:text-primary"
                        >
                          {order.orderNumber}
                        </Link>
                        <Badge variant={getStatusBadgeVariant(order.status) as 'default' | 'secondary' | 'destructive' | 'success' | 'warning' | 'info'}>
                          {ORDER_STATUSES[order.status as keyof typeof ORDER_STATUSES]?.label || order.status}
                        </Badge>
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {formatDate(order.createdAt, locale)} • {itemCount} items
                      </p>
                    </div>
                  </div>

                  {/* Customer Info */}
                  <div className="text-sm">
                    <p className="font-medium">{order.customerName}</p>
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <Phone className="h-3 w-3" />
                      {order.customerPhone}
                    </div>
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <MapPin className="h-3 w-3" />
                      {order.shippingCity}
                    </div>
                  </div>

                  {/* Total & Actions */}
                  <div className="flex flex-col items-end gap-2">
                    <div className="text-end">
                      <p className="text-lg font-bold">
                        {formatPrice(order.total, locale)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {order.paymentMethod}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {nextStatus && (
                        <Button
                          size="sm"
                          onClick={() => handleQuickStatusChange(order.id, nextStatus)}
                          disabled={isPending}
                        >
                          → {ORDER_STATUSES[nextStatus as keyof typeof ORDER_STATUSES]?.label}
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
            Page {page} of {totalPages}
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
