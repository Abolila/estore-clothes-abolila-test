import { AdminPageGate } from '@/components/admin/AdminPageGate'
import { StockAlertsClient } from './StockAlertsClient'

export default async function StockAlertsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  return (
    <AdminPageGate locale={locale} route="stockAlerts">
      <StockAlertsClient locale={locale} />
    </AdminPageGate>
  )
}
