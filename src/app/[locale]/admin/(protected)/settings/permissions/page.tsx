import { AdminPageGate } from '@/components/admin/AdminPageGate'
import { PermissionsMatrix } from './PermissionsMatrix'

export default async function PermissionsPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params;
  return (
    <AdminPageGate locale={locale} route="permissions">
      <PermissionsMatrix locale={locale} />
    </AdminPageGate>
  )
}