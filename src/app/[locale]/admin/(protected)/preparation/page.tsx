import { AdminPageGate } from '@/components/admin/AdminPageGate'
import { DeliveryBoard } from '../delivery/DeliveryBoard'
import { adminCopy } from '@/lib/admin-copy'

export default async function PreparationPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params;
  const copy = adminCopy(locale);
  return (
    <AdminPageGate locale={locale} route="preparation">
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">{copy.preparation}</h1>
        <p className="text-muted-foreground">
          {copy.preparationHint}
        </p>
        <DeliveryBoard locale={locale} mode="preparation" />
      </div>
    </AdminPageGate>
  )
}