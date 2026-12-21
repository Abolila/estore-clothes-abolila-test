import { AdminPageGate } from '@/components/admin/AdminPageGate'
import { ReceivingClient } from './ReceivingClient'

export default async function ReceivingPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  return (
    <AdminPageGate locale={locale} route="receiving">
      <ReceivingClient locale={locale} />
    </AdminPageGate>
  )
}
