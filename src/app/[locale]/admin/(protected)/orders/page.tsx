import { getTranslations } from 'next-intl/server'
import { Prisma } from '@prisma/client'
import { AdminPageGate } from '@/components/admin/AdminPageGate'
import { prisma } from '@/lib/db'
import { OrdersTable } from './OrdersTable'

interface AdminOrdersPageProps {
  params: Promise<{ locale: string }>
  searchParams: Promise<{
    search?: string
    status?: string
    page?: string
    dateFrom?: string
    dateTo?: string
  }>
}

const PAGE_SIZE = 20

async function fetchOrders(
  search: string,
  status: string,
  page: number,
  locale: string,
  dateFrom?: string,
  dateTo?: string,
) {
  const where: Prisma.OrderWhereInput = {}

  if (search.trim()) {
    where.OR = [
      { orderNumber: { contains: search.trim(), mode: 'insensitive' } },
      { customerName: { contains: search.trim(), mode: 'insensitive' } },
      { phone: { contains: search.trim(), mode: 'insensitive' } },
    ]
  }

  if (status && status !== 'ALL') {
    where.status = status as Prisma.EnumOrderStatusFilter['equals']
  }

  if (dateFrom || dateTo) {
    where.createdAt = {}
    if (dateFrom) where.createdAt.gte = new Date(`${dateFrom}T00:00:00.000Z`)
    if (dateTo) where.createdAt.lte = new Date(`${dateTo}T23:59:59.999Z`)
  }

  const skip = (page - 1) * PAGE_SIZE

  const [rows, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: {
        items: {
          include: {
            variant: {
              include: {
                product: {
                  include: {
                    translations: true,
                    images: { orderBy: { sortOrder: 'asc' }, take: 1 },
                  },
                },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: PAGE_SIZE,
    }),
    prisma.order.count({ where }),
  ])

  const orders = rows.map((order) => ({
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    customerName: order.customerName || '—',
    customerPhone: order.phone,
    shippingCity: order.shippingCity || '—',
    total: Number(order.total),
    paymentMethod: order.paymentMethod,
    createdAt: order.createdAt,
    items: order.items.map((item) => {
      const tr =
        item.variant?.product?.translations?.find((x) => x.locale === locale) ||
        item.variant?.product?.translations?.find((x) => x.locale === 'en') ||
        item.variant?.product?.translations?.[0]
      return {
        id: item.id,
        nameEn: tr?.name ?? 'Product',
        quantity: item.quantity,
        product: item.variant?.product
          ? { images: item.variant.product.images.map((img) => ({ url: img.url })) }
          : null,
      }
    }),
  }))

  return {
    orders,
    totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  }
}

export default async function AdminOrdersPage({ params, searchParams }: AdminOrdersPageProps) {
  const { locale } = await params
  const sp = await searchParams
  const t = await getTranslations('admin')

  const search = sp.search ?? ''
  const status = sp.status ?? 'ALL'
  const page = Math.max(1, parseInt(sp.page || '1', 10) || 1)
  const { orders, totalPages } = await fetchOrders(
    search,
    status,
    page,
    locale,
    sp.dateFrom,
    sp.dateTo,
  )

  return (
    <AdminPageGate locale={locale} route="orders">
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">{t('orders')}</h1>
        <OrdersTable
          orders={orders}
          locale={locale}
          currentStatus={status}
          searchQuery={search}
          page={page}
          totalPages={totalPages}
        />
      </div>
    </AdminPageGate>
  )
}