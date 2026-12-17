import { AdminPageGate } from '@/components/admin/AdminPageGate'

export default function CustomersPage({
  params: { locale },
}: {
  params: { locale: string }
}) {
  return (
    <AdminPageGate locale={locale} route="customers">
      <h1 className="text-2xl font-bold">Customers</h1>
      <p className="text-muted-foreground">Customer list (coming soon).</p>
    </AdminPageGate>
  )
}