import { AdminPageGate } from '@/components/admin/AdminPageGate'
import { MarketingCampaignsPanel } from './MarketingCampaignsPanel'

export default async function MarketingPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  return (
    <AdminPageGate locale={locale} route="marketing">
      <MarketingCampaignsPanel locale={locale} />
    </AdminPageGate>
  )
}