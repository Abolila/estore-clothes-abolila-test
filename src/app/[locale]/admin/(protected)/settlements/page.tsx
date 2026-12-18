import { AdminPageGate } from '@/components/admin/AdminPageGate'
import { SettlementsPanel } from './SettlementsPanel'

export default async function SettlementsPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params;
  return (
    <AdminPageGate locale={locale} route="settlements">
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Settlements</h1>
        <p className="text-muted-foreground">
          Record cash collected from customers and reconcile with delivery companies.
        </p>
        <SettlementsPanel locale={locale} />
      </div>
    </AdminPageGate>
  )
}