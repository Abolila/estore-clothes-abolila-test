import { AdminPageGate } from '@/components/admin/AdminPageGate'
import { SettlementsPanel } from './SettlementsPanel'
import { adminCopy } from '@/lib/admin-copy'

export default async function SettlementsPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params;
  const copy = adminCopy(locale);
  return (
    <AdminPageGate locale={locale} route="settlements">
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">{copy.settlements}</h1>
        <p className="text-muted-foreground">
          {copy.settlementsHint}
        </p>
        <SettlementsPanel locale={locale} />
      </div>
    </AdminPageGate>
  )
}