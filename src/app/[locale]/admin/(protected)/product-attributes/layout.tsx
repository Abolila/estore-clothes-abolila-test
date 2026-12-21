import { AdminPageGate } from '@/components/admin/AdminPageGate'

export default async function ProductAttributesLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  return (
    <AdminPageGate locale={locale} route="products">
      {children}
    </AdminPageGate>
  )
}
