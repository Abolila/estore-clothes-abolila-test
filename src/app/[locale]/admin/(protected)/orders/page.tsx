/**
 * @fileoverview Orders list page
 * 
 * Features:
 * - Quick view of orders by status
 * - Status tabs
 * - One-click status changes
 * - Date range filter
 * - Search by order # or phone
 * 
 * @module app/[locale]/admin/orders/page
 */

import { Suspense } from 'react'
import { getTranslations } from 'next-intl/server'
import { prisma } from '@/lib/db'
import { OrdersTable } from './OrdersTable'
import { AdminPageGate } from '@/components/admin/AdminPageGate'
import {
  ShoppingCart,
  CheckCircle,
  Truck,
  Package,
  XCircle,
  RotateCcw,
} from 'lucide-react'
import Link from 'next/link'

interface OrdersPageProps {
  params: { locale: string }
  searchParams: {
    status?: string
    search?: string
    dateFrom?: string
    dateTo?: string
    page?: string
  }
}

const STATUS_ICONS = {
  NEW: ShoppingCart,
  CONFIRMED: CheckCircle,
  PREPARING: Package,
  OUT_FOR_DELIVERY: Truck,
  DELIVERED: CheckCircle,
  CANCELLED: XCircle,
  RETURNED: RotateCcw,
}

async function getOrderStats() {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const [statusCounts, todayOrders, todayRevenue] = await Promise.all([
    prisma.order.groupBy({
      by: ['status'],
      _count: { id: true },
    }),
    prisma.order.count({
      where: { createdAt: { gte: today } },
    }),
    prisma.order.aggregate({
      where: {
        createdAt: { gte: today },
        status: { notIn: ['CANCELLED', 'RETURNED'] },
      },
      _sum: { total: true },
    }),
  ])

  const counts: Record<string, number> = {}
  statusCounts.forEach((s) => {
    counts[s.status] = s._count.id
  })

  return {
    statusCounts: counts,
    todayOrders,
    todayRevenue: todayRevenue._sum.total || 0,
  }
}

async function getOrders(filters: {
  status?: string
  search?: string
  dateFrom?: string
  dateTo?: string
  page?: number
}) {
  const where: Record<string, unknown> = {}

  if (filters.status && filters.status !== 'ALL') {
    where.status = filters.status
  }

  if (filters.search) {
    where.OR = [
      { orderNumber: { contains: filters.search } },
      { customerPhone: { contains: filters.search } },
      { customerName: { contains: filters.search } },
    ]
  }

  if (filters.dateFrom || filters.dateTo) {
    where.createdAt = {}
    if (filters.dateFrom) {
      (where.createdAt as Record<string, Date>).gte = new Date(filters.dateFrom)
    }
    if (filters.dateTo) {
      const endDate = new Date(filters.dateTo)
      endDate.setHours(23, 59, 59, 999)
      ;(where.createdAt as Record<string, Date>).lte = endDate
    }
  }

  const page = filters.page || 1
  const limit = 20

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: {
        items: {
          include: {
            product: {
              include: {
                images: { where: { isPrimary: true }, take: 1 },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.order.count({ where }),
  ])

  return { orders, total, page, totalPages: Math.ceil(total / limit) }
}

export default async function OrdersPage({
  params: { locale },
  searchParams,
}: OrdersPageProps) {
  const t = await getTranslations('orders')

  const [stats, { orders, total, page, totalPages }] = await Promise.all([
    getOrderStats(),
    getOrders({
      status: searchParams.status,
      search: searchParams.search,
      dateFrom: searchParams.dateFrom,
      dateTo: searchParams.dateTo,
      page: searchParams.page ? parseInt(searchParams.page) : 1,
    }),
  ])

  const statuses = [
    { key: 'ALL', label: 'All', count: total },
    { key: 'NEW', label: t('new'), count: stats.statusCounts['NEW'] || 0, color: 'text-blue-600' },
    { key: 'CONFIRMED', label: t('confirmed'), count: stats.statusCounts['CONFIRMED'] || 0, color: 'text-indigo-600' },
    { key: 'PREPARING', label: t('preparing'), count: stats.statusCounts['PREPARING'] || 0, color: 'text-yellow-600' },
    { key: 'OUT_FOR_DELIVERY', label: t('outForDelivery'), count: stats.statusCounts['OUT_FOR_DELIVERY'] || 0, color: 'text-purple-600' },
    { key: 'DELIVERED', label: t('delivered'), count: stats.statusCounts['DELIVERED'] || 0, color: 'text-green-600' },
    { key: 'CANCELLED', label: t('cancelled'), count: stats.statusCounts['CANCELLED'] || 0, color: 'text-red-600' },
    { key: 'RETURNED', label: t('returned'), count: stats.statusCounts['RETURNED'] || 0, color: 'text-orange-600' },
  ]

  return (
    <AdminPageGate locale={locale} route="orders">
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">{t('title')}</h1>
        <p className="text-muted-foreground">
          {stats.todayOrders} orders today • ${stats.todayRevenue.toFixed(2)} revenue
        </p>
      </div>

      {/* Status Tabs */}
      <div className="flex flex-wrap gap-2">
        {statuses.map((status) => {
          const isActive = (searchParams.status || 'ALL') === status.key
          const Icon = STATUS_ICONS[status.key as keyof typeof STATUS_ICONS] || ShoppingCart

          return (
            <Link
              key={status.key}
              href={`/${locale}/admin/orders${status.key !== 'ALL' ? `?status=${status.key}` : ''}`}
              className={`flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border hover:bg-muted'
              }`}
            >
              <Icon className="h-4 w-4" />
              {status.label}
              <span
                className={`rounded-full px-2 py-0.5 text-xs ${
                  isActive ? 'bg-primary-foreground/20' : 'bg-muted'
                }`}
              >
                {status.count}
              </span>
            </Link>
          )
        })}
      </div>

      {/* Orders Table */}
      <Suspense fallback={<div>Loading...</div>}>
        <OrdersTable
          orders={orders}
          locale={locale}
          currentStatus={searchParams.status || 'ALL'}
          searchQuery={searchParams.search || ''}
          page={page}
          totalPages={totalPages}
        />
      </Suspense>
    </div>
    </AdminPageGate>
  )
}
