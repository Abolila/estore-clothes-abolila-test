import { AdminPageGate } from '@/components/admin/AdminPageGate'

export default function ReportsPage({
  params: { locale },
}: {
  params: { locale: string }
}) {
  return (
    <AdminPageGate locale={locale} route="reports">
      <h1 className="text-2xl font-bold">Reports</h1>
      <p className="text-muted-foreground">Sales and analytics (coming soon).</p>
    </AdminPageGate>
  )
}