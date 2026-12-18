import { AdminPageGate } from '@/components/admin/AdminPageGate'

export default async function CustomersPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params;
  return (
    <AdminPageGate locale={locale} route="customers">
      <h1 className="text-2xl font-bold">Customers</h1>
      <p className="text-muted-foreground">Customer list (coming soon).</p>
    </AdminPageGate>
  )
}