import { getSession } from '@/lib/auth'
import { canAccessAdminRoute, type AdminRouteKey } from '@/lib/permissions'
import { AccessDenied } from '@/components/admin/layout/AccessDenied'

export async function AdminPageGate({
  locale,
  route,
  children,
}: {
  locale: string
  route: AdminRouteKey
  children: React.ReactNode
}) {
  const user = await getSession()
  if (!user || !canAccessAdminRoute(user.role, route)) {
    return <AccessDenied locale={locale} />
  }
  return <>{children}</>
}