import { Suspense } from 'react'
import { AdminPageGate } from '@/components/admin/AdminPageGate'
import { CustomersClient } from './CustomersClient'

export default async function CustomersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  return (
    <AdminPageGate locale={locale} route="customers">
      <Suspense fallback={null}>
        <CustomersClient locale={locale} />
      </Suspense>
    </AdminPageGate>
  )
}
