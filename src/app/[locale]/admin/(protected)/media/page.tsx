import { AdminPageGate } from '@/components/admin/AdminPageGate'
import { MediaClient } from './MediaClient'

export default async function MediaPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  return (
    <AdminPageGate locale={locale} route="media">
      <MediaClient locale={locale} />
    </AdminPageGate>
  )
}
