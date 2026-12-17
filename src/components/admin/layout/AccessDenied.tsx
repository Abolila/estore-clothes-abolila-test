import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/admin/ui/Card'
import { Button } from '@/components/admin/ui/Button'

export function AccessDenied({
  locale,
  message = 'You do not have permission to view this page.',
}: {
  locale: string
  message?: string
}) {
  return (
    <Card className="max-w-lg">
      <CardHeader>
        <CardTitle>Access denied</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-muted-foreground">{message}</p>
        <Link href={`/${locale}/admin`}>
          <Button type="button">Back to dashboard</Button>
        </Link>
      </CardContent>
    </Card>
  )
}