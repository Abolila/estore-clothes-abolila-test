import { AdminPageGate } from '@/components/admin/AdminPageGate'
import { ReportsClient } from './ReportsClient'

export default async function ReportsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  return (
    <AdminPageGate locale={locale} route="reports">
      <ReportsClient locale={locale} />
    </AdminPageGate>
  )
}
