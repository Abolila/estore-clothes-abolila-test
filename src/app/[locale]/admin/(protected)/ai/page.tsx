import { AdminPageGate } from '@/components/admin/AdminPageGate'
import { AiModelsPanel } from './AiModelsPanel'

export default async function AdminAiPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params;
  return (
    <AdminPageGate locale={locale} route="ai">
      <AiModelsPanel locale={locale} />
    </AdminPageGate>
  )
}