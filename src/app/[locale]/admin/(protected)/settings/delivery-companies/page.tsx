import { AdminPageGate } from '@/components/admin/AdminPageGate'
import { DeliveryCompaniesPanel } from './DeliveryCompaniesPanel'
import { adminCopy } from '@/lib/admin-copy'

export default async function DeliveryCompaniesPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params;
  const copy = adminCopy(locale);
  return (
    <AdminPageGate locale={locale} route="deliveryCompanies">
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">{copy.deliveryCompanies}</h1>
        <p className="text-muted-foreground">
          {locale === 'ar'
            ? 'حدد أسماء المندوبين والرسوم. لا تُعبأ أسعار المدن مسبقاً — اضبط قيمك هنا.'
            : locale === 'he'
              ? 'הגדירו שמות שליחים ועמלות. מחירי ערים אינם ממולאים מראש — הגדירו את הערכים כאן.'
              : 'Set courier names and fees. No real city prices are pre-filled — configure your own values here.'}
        </p>
        <DeliveryCompaniesPanel locale={locale} />
      </div>
    </AdminPageGate>
  )
}