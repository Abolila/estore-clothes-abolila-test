import Link from 'next/link'
import { AdminPageGate } from '@/components/admin/AdminPageGate'
import { Card, CardContent, CardHeader, CardTitle, Button } from '@/components/admin/ui'

export default function SettingsPage({
  params: { locale },
}: {
  params: { locale: string }
}) {
  return (
    <AdminPageGate locale={locale} route="settings">
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Settings</h1>
        <SettingsLinks locale={locale} />
      </div>
    </AdminPageGate>
  )
}

function SettingsLinks({ locale }: { locale: string }) {
  const links = [
    { href: `/${locale}/admin/settings/translations`, title: 'Translations' },
    { href: `/${locale}/admin/settings/permissions`, title: 'Permissions matrix' },
    { href: `/${locale}/admin/settings/delivery-companies`, title: 'Delivery companies' },
  ]
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {links.map((link) => (
        <Card key={link.href}>
          <CardHeader>
            <CardTitle>{link.title}</CardTitle>
          </CardHeader>
          <CardContent>
            <Link href={link.href}>
              <Button variant="outline">Open</Button>
            </Link>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}