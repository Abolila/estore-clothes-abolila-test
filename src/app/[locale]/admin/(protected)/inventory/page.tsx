import { AdminPageGate } from '@/components/admin/AdminPageGate'
import { InventoryClient } from './InventoryClient'

export default async function InventoryPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  return (
    <AdminPageGate locale={locale} route="inventory">
      <InventoryClient locale={locale} />
    </AdminPageGate>
  )
}
