import { AdminPageGate } from '@/components/admin/AdminPageGate'

export default function MarketingPage({
  params: { locale },
}: {
  params: { locale: string }
}) {
  return (
    <AdminPageGate locale={locale} route="marketing">
      <h1 className="text-2xl font-bold">Marketing</h1>
      <p className="text-muted-foreground">Promotions and campaigns (coming soon).</p>
    </AdminPageGate>
  )
}