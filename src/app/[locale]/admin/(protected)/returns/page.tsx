import { AdminPageGate } from '@/components/admin/AdminPageGate'
import { ReturnsClient } from './ReturnsClient'

export default async function AdminReturnsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  return (
    <AdminPageGate locale={locale} route="returns">
      <ReturnsClient locale={locale} />
    </AdminPageGate>
  )
}
