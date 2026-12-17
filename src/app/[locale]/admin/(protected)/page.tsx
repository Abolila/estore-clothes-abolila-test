/**
 * @fileoverview Admin Dashboard page
 * 
 * Features:
 * - Today's orders prominently displayed
 * - Quick stats: pending orders, today's revenue
 * - Recent activity feed
 * - Low stock alerts
 * - Quick action buttons
 * 
 * @module app/[locale]/admin/page
 */

import { Suspense } from 'react'
import { getTranslations } from 'next-intl/server'
import { prisma } from '@/lib/db'
import { formatPrice, ORDER_STATUSES } from '@/lib/utils'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/admin/ui'
import { Badge } from '@/components/admin/ui/Badge'
import {
  ShoppingCart,
  DollarSign,
  Package,
  AlertTriangle,
  Clock,
  TrendingUp,
  ArrowRight,
} from 'lucide-react'
import Link from 'next/link'
import { AdminPageGate } from '@/components/admin/AdminPageGate'

interface DashboardProps {
  params: { locale: string }
}

/**
 * Fetch dashboard statistics
 */
async function getDashboardStats() {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const [
    todaysOrders,
    pendingOrders,
    todaysRevenue,
    totalProducts,
    lowStockCount,
    recentOrders,
  ] = await Promise.all([
    prisma.order.count({
      where: { createdAt: { gte: today } },
    }),
    prisma.order.count({
      where: { status: { in: ['NEW', 'CONFIRMED', 'PREPARING'] } },
    }),
    prisma.order.aggregate({
      where: { createdAt: { gte: today }, status: { not: 'CANCELLED' } },
      _sum: { total: true },
    }),
    prisma.product.count({ where: { status: 'ACTIVE' } }),
    prisma.productVariant.count({
      where: {
        stock: { lte: prisma.productVariant.fields.lowStockThreshold },
        isActive: true,
      },
    }),
    prisma.order.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: {
        items: { include: { product: true } },
      },
    }),
  ])

  return {
    todaysOrders,
    pendingOrders,
    todaysRevenue: todaysRevenue._sum.total || 0,
    totalProducts,
    lowStockCount,
    recentOrders,
  }
}

/**
 * Stat card component
 */
function StatCard({
  title,
  value,
  icon: Icon,
  trend,
  href,
  variant = 'default',
}: {
  title: string
  value: string | number
  icon: React.ElementType
  trend?: { value: number; label: string }
  href?: string
  variant?: 'default' | 'warning' | 'success'
}) {
  const bgColors = {
    default: 'bg-primary/10 text-primary',
    warning: 'bg-yellow-100 text-yellow-700',
    success: 'bg-green-100 text-green-700',
  }

  const content = (
    <Card className="relative overflow-hidden">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="mt-2 text-3xl font-bold">{value}</p>
            {trend && (
              <div className="mt-2 flex items-center gap-1 text-sm">
                <TrendingUp className="h-4 w-4 text-green-600" />
                <span className="text-green-600">+{trend.value}%</span>
                <span className="text-muted-foreground">{trend.label}</span>
              </div>
            )}
          </div>
          <div className={`rounded-full p-3 ${bgColors[variant]}`}>
            <Icon className="h-6 w-6" />
          </div>
        </div>
        {href && (
          <Link
            href={href}
            className="absolute inset-0 flex items-end justify-end p-4 opacity-0 transition-opacity hover:opacity-100"
          >
            <ArrowRight className="h-5 w-5 text-primary" />
          </Link>
        )}
      </CardContent>
    </Card>
  )

  return href ? <Link href={href} className="block">{content}</Link> : content
}

/**
 * Recent orders table
 */
function RecentOrdersTable({
  orders,
  locale,
}: {
  orders: Awaited<ReturnType<typeof getDashboardStats>>['recentOrders']
  locale: string
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-lg">Recent Orders</CardTitle>
        <Link
          href={`/${locale}/admin/orders`}
          className="text-sm text-primary hover:underline"
        >
          View all →
        </Link>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {orders.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              No orders yet
            </p>
          ) : (
            orders.map((order) => (
              <Link
                key={order.id}
                href={`/${locale}/admin/orders/${order.id}`}
                className="flex items-center justify-between rounded-lg border p-4 hover:bg-muted/50"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                    <ShoppingCart className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium">{order.orderNumber}</p>
                    <p className="text-sm text-muted-foreground">
                      {order.customerName} • {order.items.length} items
                    </p>
                  </div>
                </div>
                <div className="text-end">
                  <p className="font-medium">{formatPrice(order.total, locale)}</p>
                  <Badge variant={order.status.toLowerCase().replace('_', '') as 'new' | 'confirmed' | 'preparing' | 'delivered' | 'cancelled' | 'returned'}>
                    {ORDER_STATUSES[order.status as keyof typeof ORDER_STATUSES]?.label || order.status}
                  </Badge>
                </div>
              </Link>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  )
}

/**
 * Quick actions panel
 */
function QuickActions({ locale }: { locale: string }) {
  const actions = [
    { label: 'Add Product', href: `/${locale}/admin/products/new`, icon: Package },
    { label: 'View Orders', href: `/${locale}/admin/orders`, icon: ShoppingCart },
    { label: 'Low Stock', href: `/${locale}/admin/inventory?filter=low`, icon: AlertTriangle },
    { label: 'Reports', href: `/${locale}/admin/reports`, icon: TrendingUp },
  ]

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Quick Actions</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-3">
          {actions.map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className="flex items-center gap-3 rounded-lg border p-3 hover:bg-muted/50"
            >
              <action.icon className="h-5 w-5 text-primary" />
              <span className="text-sm font-medium">{action.label}</span>
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

/**
 * Dashboard page component
 */
export default async function DashboardPage({ params: { locale } }: DashboardProps) {
  const t = await getTranslations('dashboard')
  const stats = await getDashboardStats()

  return (
    <AdminPageGate locale={locale} route="dashboard">
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold">{t('title')}</h1>
        <p className="text-muted-foreground">
          Welcome back! Here&apos;s what&apos;s happening today.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title={t('todaysOrders')}
          value={stats.todaysOrders}
          icon={ShoppingCart}
          href={`/${locale}/admin/orders?date=today`}
        />
        <StatCard
          title={t('pendingOrders')}
          value={stats.pendingOrders}
          icon={Clock}
          variant={stats.pendingOrders > 10 ? 'warning' : 'default'}
          href={`/${locale}/admin/orders?status=pending`}
        />
        <StatCard
          title={t('todaysRevenue')}
          value={formatPrice(stats.todaysRevenue, locale)}
          icon={DollarSign}
          variant="success"
        />
        <StatCard
          title={t('lowStock')}
          value={stats.lowStockCount}
          icon={AlertTriangle}
          variant={stats.lowStockCount > 0 ? 'warning' : 'default'}
          href={`/${locale}/admin/inventory?filter=low`}
        />
      </div>

      {/* Main Content */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recent Orders */}
        <div className="lg:col-span-2">
          <Suspense fallback={<div>Loading...</div>}>
            <RecentOrdersTable orders={stats.recentOrders} locale={locale} />
          </Suspense>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <QuickActions locale={locale} />
        </div>
      </div>
    </div>
    </AdminPageGate>
  )
}
