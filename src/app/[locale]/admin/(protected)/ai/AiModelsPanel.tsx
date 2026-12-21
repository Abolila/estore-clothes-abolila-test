'use client'

import { useCallback, useEffect, useState } from 'react'
import { Button, Card, CardContent, CardHeader, CardTitle, Badge } from '@/components/admin/ui'
import { adminCopy } from '@/lib/admin-copy'

interface ModelsResponse {
  brand: string
  local: {
    models: Array<{
      id: string
      name: string
      purpose: string
      engine: string
      file: string | null
      path?: string | null
      active: boolean
      required?: boolean
      updateId?: string
      checksumSha256?: string
    }>
    activeConfigPath: string
    activeConfig: unknown
    variationPresets: string[]
    updateCommand?: string
    modelsDir?: string
    docs?: string
    offlineDefault?: boolean
  }
  service: {
    available: boolean
    status?: string
    version?: string
    error?: string
    offline?: boolean
    local_weights?: {
      u2net_present?: boolean
      u2net_path?: string
      models_dir?: string
    }
    remote?: unknown
  }
}

export function AiModelsPanel({ locale }: { locale: string }) {
  const copy = adminCopy(locale)
  const [data, setData] = useState<ModelsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [reloading, setReloading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/ai/models')
      if (!res.ok) throw new Error('Failed to load models')
      setData(await res.json())
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Load failed')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const reload = async () => {
    setReloading(true)
    setMessage(null)
    try {
      const res = await fetch('/api/admin/ai/reload', { method: 'POST' })
      const body = await res.json()
      if (!res.ok) throw new Error(body.error || 'Reload failed')
      setMessage(body.service?.message ?? 'Config reloaded')
      await load()
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Reload failed')
    } finally {
      setReloading(false)
    }
  }

  if (loading && !data) {
    return <p className="text-muted-foreground">{locale === 'ar' ? 'جاري تحميل النماذج المحلية…' : locale === 'he' ? 'טוען מודלים מקומיים…' : 'Loading local AI models…'}</p>
  }

  const updateCmd = data?.local.updateCommand || 'pnpm image-ai:models'

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{copy.ai}</h1>
          <p className="text-muted-foreground">
            {locale === 'ar'
              ? 'نماذج مجانية على المعالج فقط — بلا واجهات سحابية مدفوعة. الأوزان تحت '
              : locale === 'he'
                ? 'מודלים חינמיים על המעבד בלבד — בלי ממשקי ענן בתשלום. המשקלים נמצאים תחת '
                : 'Free CPU models only — no paid cloud APIs. Weights live under '}
            <code className="break-all text-xs">{data?.local.modelsDir || 'apps/image-ai/models'}</code>
            {locale === 'ar' ? '. الاستدلال يبقى دون اتصال.' : locale === 'he' ? '. ההסקה נשארת לא מקוונת.' : '. Inference stays offline (`IMAGE_AI_OFFLINE=1`).'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => void load()} isLoading={loading && !!data}>
            {locale === 'ar' ? 'إعادة التحقق' : locale === 'he' ? 'בדיקה מחדש' : 'Recheck status'}
          </Button>
          <Button onClick={reload} isLoading={reloading} disabled={!data?.service.available}>
            {locale === 'ar' ? 'إعادة تحميل الإعداد' : locale === 'he' ? 'טעינת הגדרות מחדש' : 'Reload config'}
          </Button>
        </div>
      </div>

      {message && (
        <div className="rounded-lg border bg-muted/50 p-3 text-sm">{message}</div>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>{locale === 'ar' ? 'حالة الخدمة' : locale === 'he' ? 'סטטוס השירות' : 'Service status'}</CardTitle>
          <div className="flex gap-2">
            <Badge variant={data?.service.available ? 'success' : 'warning'}>
              {data?.service.available
                ? locale === 'ar' ? 'متصل' : locale === 'he' ? 'מחובר' : 'Online'
                : locale === 'ar' ? 'غير متصل' : locale === 'he' ? 'לא מחובר' : 'Offline'}
            </Badge>
            {data?.service.available && (
              <Badge variant={data.service.offline !== false ? 'success' : 'warning'}>
                {data.service.offline !== false
                  ? locale === 'ar' ? 'أوزان محلية' : locale === 'he' ? 'משקלים מקומיים' : 'Local weights'
                  : locale === 'ar' ? 'الشبكة مسموحة' : locale === 'he' ? 'רשת מותרת' : 'Network allowed'}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-1">
          {data?.service.available ? (
            <>
              <p>{locale === 'ar' ? 'الحالة' : locale === 'he' ? 'סטטוס' : 'Status'}: {data.service.status}</p>
              <p>{locale === 'ar' ? 'الإصدار' : locale === 'he' ? 'גרסה' : 'Version'}: {data.service.version}</p>
              {data.service.local_weights && (
                <p>
                  U²-Net:{' '}
                  {data.service.local_weights.u2net_present
                    ? locale === 'ar' ? 'موجود' : locale === 'he' ? 'קיים' : 'present'
                    : locale === 'ar' ? 'مفقود' : locale === 'he' ? 'חסר' : 'missing'}{' '}
                  {data.service.local_weights.u2net_path
                    ? `(${data.service.local_weights.u2net_path})`
                    : ''}
                </p>
              )}
            </>
          ) : (
            <>
              <p>
                {locale === 'ar'
                  ? 'توليد صور المنتجات غير متاح على هذا الخادم الآن. يمكنك مراجعة قائمة النماذج أدناه وإدارة الصور يدوياً من صفحة المنتج.'
                  : locale === 'he'
                    ? 'יצירת תמונות מוצר אינה זמינה בשרת הזה כעת. אפשר לעיין ברשימת המודלים למטה ולנהל תמונות ידנית מדף המוצר.'
                    : 'Product image generation cannot run on this server right now. Review the model list below, or manage images manually on the product page.'}
              </p>
              <p>
                {typeof data?.service.error === 'string' && data.service.error.includes('not configured')
                  ? (locale === 'ar'
                      ? 'IMAGE_AI_URL غير مضبوط — لا مفتاح ولا عنوان خدمة يمكن اختراعه من هنا.'
                      : locale === 'he'
                        ? 'IMAGE_AI_URL לא מוגדר — אין ליצור כאן מפתח או כתובת שירות.'
                        : 'IMAGE_AI_URL is not configured — no API key or service URL is invented here.')
                  : data?.service.error === 'fetch failed'
                    ? (locale === 'ar' ? 'تعذّر الاتصال بالخدمة.' : locale === 'he' ? 'החיבור לשירות נכשל.' : 'The image service did not answer.')
                    : data?.service.error ||
                      (locale === 'ar'
                        ? 'الخدمة غير متاحة — قائمة النماذج أدناه ما زالت تعكس الإعداد المحلي.'
                        : locale === 'he'
                          ? 'השירות לא זמין — רשימת המודלים למטה עדיין משקפת את ההגדרה המקומית.'
                          : 'Service unreachable — model list below still reflects local configuration.')}
              </p>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{locale === 'ar' ? 'كيف تحدّث نموذجاً' : locale === 'he' ? 'איך מעדכנים מודל' : 'How to update a model'}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>
            {locale === 'ar'
              ? 'نزّل أو حدّث نموذجاً واحداً بالمعرّف (وقت الإعداد فقط — ليس أثناء الطلبات):'
              : locale === 'he'
                ? 'הורידו או רעננו מודל אחד לפי מזהה (בזמן ההתקנה בלבד — לא בזמן בקשות):'
                : 'Download / refresh one model by id (setup time only — not during requests):'}
          </p>
          <pre className="overflow-x-auto rounded bg-muted p-3 text-xs text-foreground">
            {`${updateCmd} -- rembg-u2net\n${updateCmd} -- realesrgan-x4plus-anime --record\n${updateCmd}:verify`}
          </pre>
          <p>
            Docs: <code className="text-xs">{data?.local.docs || 'docs/AI_MODELS.md'}</code>
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{locale === 'ar' ? 'ملف الإعداد النشط' : locale === 'he' ? 'קובץ ההגדרות הפעיל' : 'Active config file'}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <code className="block rounded bg-muted p-2 text-xs break-all">
            {data?.local.activeConfigPath}
          </code>
          <pre className="max-h-64 overflow-auto rounded bg-muted p-3 text-xs">
            {JSON.stringify(data?.local.activeConfig, null, 2)}
          </pre>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{locale === 'ar' ? 'النماذج المسجّلة' : locale === 'he' ? 'מודלים רשומים' : 'Registered models'}</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="divide-y">
            {data?.local.models.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <p className="font-medium">{m.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {m.purpose} · {m.engine}
                    {m.file ? ` · ${m.file}` : ''}
                    {m.required ? (locale === 'ar' ? ' · مطلوب' : locale === 'he' ? ' · נדרש' : ' · required') : ''}
                    {m.updateId ? ` · update: ${m.updateId}` : ''}
                  </p>
                  {m.checksumSha256 && (
                    <p className="text-xs text-muted-foreground font-mono break-all">
                      sha256:{m.checksumSha256.slice(0, 16)}…
                    </p>
                  )}
                </div>
                <Badge variant={m.active ? 'success' : 'secondary'}>
                  {m.active
                    ? locale === 'ar' ? 'نشط' : locale === 'he' ? 'פעיל' : 'Active'
                    : locale === 'ar' ? 'غير نشط' : locale === 'he' ? 'לא פעיל' : 'Inactive'}
                </Badge>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-muted-foreground">
            {locale === 'ar' ? 'إعدادات التنويع' : locale === 'he' ? 'הגדרות וריאציה' : 'Variation presets'}: {data?.local.variationPresets.join(', ')}
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
