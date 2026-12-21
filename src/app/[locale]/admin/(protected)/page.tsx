import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ShoppingCart, Package, Users, TrendingUp } from 'lucide-react'
import { AdminPageGate } from '@/components/admin/AdminPageGate'
import { prisma } from '@/lib/db'
import { formatPrice } from '@/lib/utils'
import { orderStatusLabel } from '@/lib/admin-copy'

interface AdminDashboardProps {
  params: Promise<{ locale: string }>
}

async function loadDashboard(locale: string) {
  const [orderAgg, orderCount, productCount, customerCount, recentOrders, itemGroups] =
    await Promise.all([
      prisma.order.aggregate({
        where: { status: { not: 'CANCELLED' } },
        _sum: { total: true },
      }),
      prisma.order.count({ where: { status: { not: 'CANCELLED' } } }),
      prisma.product.count({ where: { status: 'ACTIVE' } }),
      prisma.order.findMany({ select: { phone: true }, distinct: ['phone'] }).then((rows) => rows.length),
      prisma.order.findMany({
        orderBy: { createdAt: 'desc' },
        take: 4,
        select: {
          id: true,
          orderNumber: true,
          customerName: true,
          total: true,
          status: true,
        },
      }),
      prisma.orderItem.groupBy({
        by: ['productVariantId'],
        _sum: { quantity: true },
        orderBy: { _sum: { quantity: 'desc' } },
        take: 4,
      }),
    ])

  const variantIds = itemGroups.map((g) => g.productVariantId)
  const variants =
    variantIds.length > 0
      ? await prisma.productVariant.findMany({
          where: { id: { in: variantIds } },
          include: {
            product: {
              include: {
                translations: true,
                images: { orderBy: { sortOrder: 'asc' }, take: 1 },
              },
            },
          },
        })
      : []

  const variantMap = new Map(variants.map((v) => [v.id, v]))
  const topProducts = itemGroups
    .map((g) => {
      const variant = variantMap.get(g.productVariantId)
      const product = variant?.product
      const tr =
        product?.translations?.find((x) => x.locale === locale) ||
        product?.translations?.find((x) => x.locale === 'en') ||
        product?.translations?.[0]
      return {
        id: product?.id ?? g.productVariantId,
        name: tr?.name ?? 'Product',
        imageUrl: product?.images?.[0]?.url,
        sales: g._sum.quantity ?? 0,
        price: product ? Number(product.price) : 0,
      }
    })
    .filter((p) => p.sales > 0)

  return {
    totalSales: Number(orderAgg._sum.total ?? 0),
    orderCount,
    productCount,
    customerCount,
    recentOrders,
    topProducts,
  }
}

export default async function AdminDashboard({ params }: AdminDashboardProps) {
  const { locale } = await params
  const t = await getTranslations('admin')
  const data = await loadDashboard(locale)

  const stats = [
    {
      title:
        locale === 'ar' ? 'إجمالي المبيعات' : locale === 'he' ? 'סה"כ מכירות' : 'Total Sales',
      value: formatPrice(data.totalSales, locale),
      icon: TrendingUp,
    },
    {
      title: t('orders'),
      value: String(data.orderCount),
      icon: ShoppingCart,
    },
    {
      title: t('products'),
      value: String(data.productCount),
      icon: Package,
    },
    {
      title: t('customers'),
      value: String(data.customerCount),
      icon: Users,
    },
  ]

  const statusColors: Record<string, string> = {
    PENDING: 'bg-yellow-100 text-yellow-800',
    CONFIRMED: 'bg-blue-100 text-blue-800',
    PROCESSING: 'bg-purple-100 text-purple-800',
    SHIPPED: 'bg-indigo-100 text-indigo-800',
    DELIVERED: 'bg-green-100 text-green-800',
    CANCELLED: 'bg-red-100 text-red-800',
  }

  const recentTitle =
    locale === 'ar' ? 'الطلبات الأخيرة' : locale === 'he' ? 'הזמנות אחרונות' : 'Recent Orders'
  const topTitle =
    locale === 'ar'
      ? 'المنتجات الأكثر مبيعاً'
      : locale === 'he'
        ? 'המוצרים הנמכרים ביותר'
        : 'Top Selling Products'
  const salesLabel = (n: number) =>
    locale === 'ar' ? `${n} عملية بيع` : locale === 'he' ? `${n} מכירות` : `${n} sales`

  return (
    <AdminPageGate locale={locale} route="dashboard">
      <div className="min-w-0 space-y-6">
        <h1 className="text-2xl font-bold">{t('dashboard')}</h1>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat, index) => {
            const Icon = stat.icon
            return (
              <Card key={index} className="min-w-0">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm text-gray-500">{stat.title}</p>
                      <p className="mt-1 text-2xl font-bold">{stat.value}</p>
                    </div>
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-100">
                      <Icon className="h-6 w-6 text-gray-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        <div className="grid min-w-0 gap-6 lg:grid-cols-2">
          <Card className="min-w-0">
            <CardHeader>
              <CardTitle>{recentTitle}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {data.recentOrders.length === 0 ? (
                  <p className="text-sm text-gray-500">
                    {locale === 'ar' ? 'لا طلبات بعد' : locale === 'he' ? 'אין הזמנות עדיין' : 'No orders yet'}
                  </p>
                ) : (
                  data.recentOrders.map((order) => (
                    <Link
                      key={order.id}
                      href={`/${locale}/admin/orders/${order.id}`}
                      className="flex min-w-0 items-center justify-between gap-3 rounded-lg border border-gray-200 p-4 hover:bg-gray-50"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium">{order.orderNumber}</p>
                        <p className="truncate text-sm text-gray-500">{order.customerName || '—'}</p>
                      </div>
                      <div className="shrink-0 text-end">
                        <p className="font-bold">{formatPrice(Number(order.total), locale)}</p>
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 text-xs ${
                            statusColors[order.status] ?? 'bg-gray-100 text-gray-800'
                          }`}
                        >
                          {orderStatusLabel(order.status, locale)}
                        </span>
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="min-w-0">
            <CardHeader>
              <CardTitle>{topTitle}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {data.topProducts.length === 0 ? (
                  <p className="text-sm text-gray-500">
                    {locale === 'ar'
                      ? 'لا بيانات مبيعات بعد'
                      : locale === 'he'
                        ? 'אין נתוני מכירות עדיין'
                        : 'No sales data yet'}
                  </p>
                ) : (
                  data.topProducts.map((product) => (
                    <div
                      key={product.id}
                      className="flex min-w-0 items-center gap-4 rounded-lg border border-gray-200 p-4"
                    >
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded bg-gray-100">
                        {product.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={product.imageUrl}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        ) : null}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium break-words">{product.name}</p>
                        <p className="text-sm text-gray-500">{salesLabel(product.sales)}</p>
                      </div>
                      <p className="shrink-0 font-bold">{formatPrice(product.price, locale)}</p>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminPageGate>
  )
}