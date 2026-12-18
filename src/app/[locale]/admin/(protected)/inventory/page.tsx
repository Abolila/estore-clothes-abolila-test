import { AdminPageGate } from '@/components/admin/AdminPageGate'

export default async function InventoryPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params;
  return (
    <AdminPageGate locale={locale} route="inventory">
      <h1 className="text-2xl font-bold">Inventory</h1>
      <p className="text-muted-foreground">Stock levels and adjustments (coming soon).</p>
    </AdminPageGate>
  )
}