import { AdminPageGate } from '@/components/admin/AdminPageGate'
import { PermissionsMatrix } from './PermissionsMatrix'

export default function PermissionsPage({
  params: { locale },
}: {
  params: { locale: string }
}) {
  return (
    <AdminPageGate locale={locale} route="permissions">
      <PermissionsMatrix />
    </AdminPageGate>
  )
}