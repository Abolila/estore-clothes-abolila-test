import { AdminPageGate } from '@/components/admin/AdminPageGate'
import { DeliveryCompaniesPanel } from './DeliveryCompaniesPanel'

export default async function DeliveryCompaniesPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params;
  return (
    <AdminPageGate locale={locale} route="deliveryCompanies">
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Delivery companies</h1>
        <p className="text-muted-foreground">
          Set courier names and fees. No real city prices are pre-filled — configure your own
          values here.
        </p>
        <DeliveryCompaniesPanel locale={locale} />
      </div>
    </AdminPageGate>
  )
}