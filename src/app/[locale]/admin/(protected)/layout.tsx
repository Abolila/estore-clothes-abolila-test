import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'
import { isAdminPanelRole } from '@/lib/permissions'
import { AdminShell } from '@/components/admin/layout/AdminShell'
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
    <AdminShell
      locale={locale}
      role={user.role}
      storeSettings={storeSettings}
      user={{
        name: user.name,
        email: user.email,
        role: user.role,
      }}
    >
      {children}
    </AdminShell>
  )
}
