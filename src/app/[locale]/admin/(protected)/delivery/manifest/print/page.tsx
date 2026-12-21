// @ts-nocheck
import { prisma } from '@/lib/db'
import { DailyManifest, ManifestEmpty } from './DailyManifest'
import { deliveryCompanyLabel } from '@/lib/delivery'
import { placeLabel } from '@/lib/admin-copy'

interface Props {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ ids?: string; date?: string; companyId?: string }>
}

function localizedCity(value: string | null | undefined, locale: string) {
  if (!value) return '—'
  const label = placeLabel(value, locale)
  return label === '—' ? value : label
}

export default async function ManifestPrintPage({ params, searchParams }: Props) {
  const { locale } = await params
  const sp = await searchParams
  const ids = sp.ids?.split(',').filter(Boolean) ?? []
  if (ids.length === 0) {
    return <ManifestEmpty locale={locale} />
  }

  const orders = await prisma.order.findMany({
    where: { id: { in: ids } },
    orderBy: { orderNumber: 'asc' },
  })

  if (orders.length === 0) {
    return <ManifestEmpty locale={locale} />
  }

  let companyName: string | null = null
  if (sp.companyId) {
    const company = await prisma.deliveryCompany.findUnique({
      where: { id: sp.companyId },
    })
    if (company) companyName = deliveryCompanyLabel(company, locale)
  }

  const manifestDate = sp.date || new Date().toISOString().slice(0, 10)

  const settingsRows = await prisma.storeSetting.findMany({
    where: {
      key: { in: ['store_name', 'store_name_ar', 'store_name_he'] },
    },
  })
  const storeSettings: Record<string, string> = {}
  for (const row of settingsRows) {
    storeSettings[row.key] = row.value
  }

  const manifestOrders = orders.map((order) => ({
    id: order.id,
    orderNumber: order.orderNumber,
    customerName: order.customerName || "—",
    customerPhone: order.phone,
    shippingCity: order.shippingCity || "—",
    shippingArea: order.shippingArea,
    total: Number(order.total),
    deliveryCompany: order.deliveryCompany,
    status: order.status,
  }));

  return (
    <DailyManifest
      orders={manifestOrders.map((order) => ({
        ...order,
        shippingCity: localizedCity(order.shippingCity, locale),
      }))}
      companyName={companyName}
      manifestDate={manifestDate}
      locale={locale}
      storeSettings={storeSettings}
    />
  )
}
