import { AdminPageGate } from '@/components/admin/AdminPageGate'
import { DeliveryBoard } from '../delivery/DeliveryBoard'

export default async function PreparationPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params;
  return (
    <AdminPageGate locale={locale} route="preparation">
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Preparation</h1>
        <p className="text-muted-foreground">
          Confirm picking and packing before handoff to delivery companies.
        </p>
        <DeliveryBoard locale={locale} mode="preparation" />
      </div>
    </AdminPageGate>
  )
}