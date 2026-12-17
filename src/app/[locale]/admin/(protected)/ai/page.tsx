import { AdminPageGate } from '@/components/admin/AdminPageGate'
import { AiModelsPanel } from './AiModelsPanel'

export default function AdminAiPage({
  params: { locale },
}: {
  params: { locale: string }
}) {
  return (
    <AdminPageGate locale={locale} route="ai">
      <AiModelsPanel />
    </AdminPageGate>
  )
}