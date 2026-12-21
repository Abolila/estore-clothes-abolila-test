import { AdminPageGate } from '@/components/admin/AdminPageGate'

export default async function AttributeTemplatesLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  return (
    <AdminPageGate locale={locale} route="settings">
      {children}
    </AdminPageGate>
  )
}
