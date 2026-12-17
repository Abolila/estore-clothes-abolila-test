// @ts-nocheck
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/db'
import { DailyManifest } from './DailyManifest'
import { deliveryCompanyLabel } from '@/lib/delivery'

interface Props {
  params: { locale: string }
  searchParams: { ids?: string; date?: string; companyId?: string }
}

export default async function ManifestPrintPage({
  params: { locale },
  searchParams,
}: Props) {
  const ids = searchParams.ids?.split(',').filter(Boolean) ?? []
  if (ids.length === 0) notFound()

  const orders = await prisma.order.findMany({
    where: { id: { in: ids } },
    orderBy: { orderNumber: 'asc' },
  })

  if (orders.length === 0) notFound()

  let companyName: string | null = null
  if (searchParams.companyId) {
    const company = await prisma.deliveryCompany.findUnique({
      where: { id: searchParams.companyId },
    })
    if (company) companyName = deliveryCompanyLabel(company, locale)
  }

  const manifestDate =
    searchParams.date || new Date().toISOString().slice(0, 10)

  const settingsRows = await prisma.storeSetting.findMany({
    where: {
      key: { in: ['store_name', 'store_name_ar', 'store_name_he'] },
    },
  })
  const storeSettings: Record<string, string> = {}
  for (const row of settingsRows) {
    storeSettings[row.key] = row.value
  }

  return (
    <DailyManifest
      orders={orders}
      companyName={companyName}
      manifestDate={manifestDate}
      locale={locale}
      storeSettings={storeSettings}
    />
  )
}