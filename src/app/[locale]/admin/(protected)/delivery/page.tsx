import { AdminPageGate } from '@/components/admin/AdminPageGate'
import { DeliveryBoard } from './DeliveryBoard'

export default function DeliveryPage({ params: { locale } }: { params: { locale: string } }) {
  return (
    <AdminPageGate locale={locale} route="delivery">
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Delivery</h1>
        <p className="text-muted-foreground">
          Assign couriers manually and print labels or manifests. This does not record collected
          cash.
        </p>
        <DeliveryBoard locale={locale} mode="delivery" />
      </div>
    </AdminPageGate>
  )
}