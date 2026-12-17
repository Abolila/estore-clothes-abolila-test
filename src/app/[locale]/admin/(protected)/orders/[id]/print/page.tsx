/**
 * @fileoverview Delivery slip print page
 * 
 * Features:
 * - A5 paper format
 * - 80mm thermal format
 * - QR code with order number
 * - Clean printable layout
 * 
 * @module app/[locale]/admin/orders/[id]/print/page
 */

// @ts-nocheck
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/db'
import { DeliverySlip } from './DeliverySlip'
import { CustomerReceipt } from './CustomerReceipt'
import { CourierLabel } from './CourierLabel'

interface PrintPageProps {
  params: { locale: string; id: string }
  searchParams: { format?: 'a5' | 'thermal'; doc?: 'slip' | 'receipt' | 'label' }
}

async function getOrder(id: string) {
  return prisma.order.findUnique({
    where: { id },
    include: {
      items: {
        include: {
          product: true,
          variant: true,
        },
      },
    },
  })
}

async function getStoreSettings() {
  const settings = await prisma.storeSetting.findMany()
  const result: Record<string, string> = {}
  settings.forEach((s) => {
    result[s.key] = s.value
  })
  return result
}

export default async function PrintPage({
  params: { locale, id },
  searchParams,
}: PrintPageProps) {
  const [order, storeSettings] = await Promise.all([
    getOrder(id),
    getStoreSettings(),
  ])

  if (!order) {
    notFound()
  }

  const format = searchParams.format || 'a5'
  const doc = searchParams.doc || 'slip'

  if (doc === 'receipt') {
    return (
      <CustomerReceipt
        order={order}
        storeSettings={storeSettings}
        format={format}
        locale={locale}
      />
    )
  }

  if (doc === 'label') {
    return (
      <CourierLabel
        order={order}
        storeSettings={storeSettings}
        format={format}
        locale={locale}
      />
    )
  }

  return (
    <DeliverySlip
      order={order}
      storeSettings={storeSettings}
      format={format}
      locale={locale}
    />
  )
}
