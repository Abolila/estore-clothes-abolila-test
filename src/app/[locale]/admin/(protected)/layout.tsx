import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'
import { isAdminPanelRole } from '@/lib/permissions'
import { Sidebar } from '@/components/admin/layout/Sidebar'
import { Header } from '@/components/admin/layout/Header'

export default async function ProtectedAdminLayout({
  children,
  params: { locale },
}: {
  children: React.ReactNode
  params: { locale: string }
}) {
  const user = await getSession()

  if (!user) {
    redirect(`/${locale}/admin/login`)
  }

  if (!isAdminPanelRole(user.role)) {
    redirect(`/${locale}`)
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <Sidebar locale={locale} role={user.role} />
      <Header locale={locale} user={user} sidebarCollapsed={false} />
      <main className="ms-64 pt-16">
        <div className="p-6">{children}</div>
      </main>
    </div>
  )
}