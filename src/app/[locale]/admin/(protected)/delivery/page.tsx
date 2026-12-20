import { AdminPageGate } from '@/components/admin/AdminPageGate'
import { DeliveryBoard } from './DeliveryBoard'
import { adminCopy } from '@/lib/admin-copy'

export default async function DeliveryPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params;
  const copy = adminCopy(locale);
  return (
    <AdminPageGate locale={locale} route="delivery">
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">{copy.delivery}</h1>
        <p className="text-muted-foreground">
          {copy.deliveryHint}
        </p>
        <DeliveryBoard locale={locale} mode="delivery" />
      </div>
    </AdminPageGate>
  )
}