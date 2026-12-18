import { AdminPageGate } from '@/components/admin/AdminPageGate'

export default async function ReportsPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params;
  return (
    <AdminPageGate locale={locale} route="reports">
      <h1 className="text-2xl font-bold">Reports</h1>
      <p className="text-muted-foreground">Sales and analytics (coming soon).</p>
    </AdminPageGate>
  )
}