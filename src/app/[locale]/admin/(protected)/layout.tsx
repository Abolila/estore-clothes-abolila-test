import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'
import { isAdminPanelRole } from '@/lib/permissions'
import { Sidebar } from '@/components/admin/layout/Sidebar'
import { Header } from '@/components/admin/layout/Header'
import { prisma } from '@/lib/db'

async function getStoreSettings(): Promise<Record<string, string>> {
  const rows = await prisma.storeSetting.findMany({
    where: {
      key: { in: ['store_name', 'store_name_ar', 'store_name_he'] },
    },
  })
  const settings: Record<string, string> = {}
  for (const row of rows) {
    settings[row.key] = row.value
  }
  return settings
}

export default async function ProtectedAdminLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const user = await getSession()

  if (!user) {
    redirect(`/${locale}/admin/login`)
  }

  if (!isAdminPanelRole(user.role)) {
    redirect(`/${locale}`)
  }

  const storeSettings = await getStoreSettings()

  return (
    <div className="min-h-screen bg-muted/30">
      <Sidebar locale={locale} role={user.role} storeSettings={storeSettings} />
      <Header locale={locale} user={user} sidebarCollapsed={false} />
      <main className="ms-64 pt-16">
        <div className="p-6">{children}</div>
      </main>
    </div>
  )
}