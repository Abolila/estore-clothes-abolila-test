'use client'

import { useCallback, useEffect, useState } from 'react'
import Image from 'next/image'
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '@/components/admin/ui'
import { useRouter } from 'next/navigation'
import { pickLocale } from '@/lib/admin-copy'

interface Variation {
  id: string
  type: string
  label: string
  previewUrl: string
  imageUrl: string
}

interface Props {
  productId: string
  locale: string
  existingImages: { id: string; url: string; thumbnailUrl: string | null }[]
}

type ServiceState = 'checking' | 'online' | 'offline'

export function ProductImageStudio({ productId, locale, existingImages }: Props) {
  const router = useRouter()
  const L = (en: string, ar: string, he: string) => pickLocale(locale, en, ar, he)
  const [file, setFile] = useState<File | null>(null)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [variations, setVariations] = useState<Variation[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [serviceState, setServiceState] = useState<ServiceState>('checking')
  const [serviceDetail, setServiceDetail] = useState<string | null>(null)

  const refreshService = useCallback(async () => {
    setServiceState('checking')
    try {
      const res = await fetch('/api/admin/ai/models')
      if (!res.ok) {
        setServiceState('offline')
        setServiceDetail(L(
          'Could not check the image service.',
          'تعذّر التحقق من خدمة الصور.',
          'לא ניתן לבדוק את שירות התמונות.'
        ))
        return
      }
      const body = await res.json()
      const available = Boolean(body?.service?.available)
      setServiceState(available ? 'online' : 'offline')
      if (!available) {
        const err = typeof body?.service?.error === 'string' ? body.service.error : ''
        setServiceDetail(
          err.includes('not configured')
            ? L(
                'IMAGE_AI_URL is not set on this server. Upload and save the original photo manually.',
                'IMAGE_AI_URL غير مضبوط على هذا الخادم. ارفع الصورة الأصلية واحفظها يدوياً.',
                'IMAGE_AI_URL לא מוגדר בשרת הזה. העלו ושמרו את התמונה המקורית ידנית.'
              )
            : L(
                'Image service is offline. Generation is unavailable — save the original manually.',
                'خدمة الصور غير متصلة. التوليد غير متاح — احفظ الأصل يدوياً.',
                'שירות התמונות לא מחובר. יצירה אינה זמינה — שמרו את המקור ידנית.'
              )
        )
      } else {
        setServiceDetail(null)
      }
    } catch {
      setServiceState('offline')
      setServiceDetail(L(
        'Image service is offline. Generation is unavailable — save the original manually.',
        'خدمة الصور غير متصلة. التوليد غير متاح — احفظ الأصل يدوياً.',
        'שירות התמונות לא מחובר. יצירה אינה זמינה — שמרו את המקור ידנית.'
      ))
    }
  }, [locale])

  useEffect(() => {
    void refreshService()
  }, [refreshService])

  const generate = useCallback(async () => {
    if (serviceState !== 'online') {
      setError(L(
        'Image generation is unavailable while the local AI service is offline.',
        'توليد الصور غير متاح بينما خدمة الذكاء المحلي غير متصلة.',
        'יצירת תמונות אינה זמינה כששירות הבינה המקומי לא מחובר.'
      ))
      return
    }
    if (!file) {
      setError(L('Choose a product photo first', 'اختر صورة للمنتج أولاً', 'בחרו קודם תמונת מוצר'))
      return
    }
    setLoading(true)
    setError(null)
    setNotice(null)
    setVariations([])
    setSessionId(null)
    setSelectedId(null)

    const form = new FormData()
    form.append('file', file)

    try {
      const res = await fetch(
        `/api/admin/products/${productId}/images/variations`,
        { method: 'POST', body: form }
      )
      const body = await res.json()
      if (!body.ok) {
        if (body.serviceAvailable === false) {
          setServiceState('offline')
          setServiceDetail(body.message || body.error || serviceDetail)
        }
        setNotice(body.message || body.error)
        return
      }
      setSessionId(body.sessionId)
      setVariations(body.variations)
      if (body.variations.length >= 3) {
        setNotice(L(
          `Generated ${body.variations.length} variations. Pick one to save.`,
          `تم إنشاء ${body.variations.length} تنويعات. اختر واحدة للحفظ.`,
          `נוצרו ${body.variations.length} וריאציות. בחרו אחת לשמירה.`
        ))
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : L('Request failed', 'فشل الطلب', 'הבקשה נכשלה'))
    } finally {
      setLoading(false)
    }
  }, [file, productId, serviceState, serviceDetail, locale])

  const saveManual = async () => {
    if (!file) return
    setLoading(true)
    setError(null)
    try {
      const buffer = await file.arrayBuffer()
      const base64 = btoa(
        new Uint8Array(buffer).reduce((s, b) => s + String.fromCharCode(b), '')
      )
      const res = await fetch(`/api/admin/products/${productId}/images/select`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64, isPrimary: true }),
      })
      if (!res.ok) {
        const body = await res.json()
        throw new Error(body.error || L('Save failed', 'فشل الحفظ', 'השמירה נכשלה'))
      }
      setNotice(L('Original image saved.', 'تم حفظ الصورة الأصلية.', 'התמונה המקורית נשמרה.'))
      router.refresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : L('Save failed', 'فشل الحفظ', 'השמירה נכשלה'))
    } finally {
      setLoading(false)
    }
  }

  const saveSelection = async () => {
    if (!sessionId || !selectedId) return
    const selected = variations.find((v) => v.id === selectedId)
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/admin/products/${productId}/images/select`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          variationId: selectedId,
          variationType: selected?.type,
          isPrimary: true,
        }),
      })
      if (!res.ok) {
        const body = await res.json()
        throw new Error(body.error || L('Save failed', 'فشل الحفظ', 'השמירה נכשלה'))
      }
      setNotice(L(
        `Saved "${selected?.label}" as product image.`,
        `تم حفظ "${selected?.label}" كصورة للمنتج.`,
        `"${selected?.label}" נשמרה כתמונת מוצר.`
      ))
      router.refresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : L('Save failed', 'فشل الحفظ', 'השמירה נכשלה'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{L('AI image variations', 'تنويعات صور الذكاء الاصطناعي', 'וריאציות תמונה של בינה')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={serviceState === 'online' ? 'success' : serviceState === 'checking' ? 'secondary' : 'warning'}>
              {serviceState === 'online'
                ? L('Service online', 'الخدمة متصلة', 'השירות מחובר')
                : serviceState === 'checking'
                  ? L('Checking service…', 'جاري التحقق من الخدمة…', 'בודקים את השירות…')
                  : L('Service offline', 'الخدمة غير متصلة', 'השירות לא מחובר')}
            </Badge>
            {serviceState === 'offline' && (
              <Button variant="ghost" size="sm" onClick={() => void refreshService()}>
                {L('Recheck', 'إعادة التحقق', 'בדיקה מחדש')}
              </Button>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            {serviceState === 'online'
              ? L(
                  'Request 3–5 styles: clean background, enhanced, studio, lifestyle, high contrast.',
                  'اطلب 3–5 أنماط: خلفية نظيفة، محسّنة، استوديو، أسلوب حياة، تباين عالٍ.',
                  'בקשו 3–5 סגנונות: רקע נקי, משופר, סטודיו, לייפסטייל, ניגודיות גבוהה.'
                )
              : serviceDetail ||
                L(
                  'Generation needs the local image service. You can still upload and save the original photo.',
                  'التوليد يحتاج خدمة الصور المحلية. ما زال بإمكانك رفع الصورة الأصلية وحفظها.',
                  'יצירה דורשת את שירות התמונות המקומי. עדיין אפשר להעלות ולשמור את המקור.'
                )}
          </p>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={generate}
              isLoading={loading}
              disabled={!file || serviceState !== 'online'}
              title={
                serviceState !== 'online'
                  ? L('Unavailable while offline', 'غير متاح دون اتصال', 'לא זמין במצב לא מקוון')
                  : undefined
              }
            >
              {L('Generate variations', 'إنشاء التنويعات', 'יצירת וריאציות')}
            </Button>
            <Button variant="outline" onClick={saveManual} disabled={!file || loading}>
              {L('Save original only', 'حفظ الأصل فقط', 'שמירת המקור בלבד')}
            </Button>
            {selectedId && (
              <Button variant="success" onClick={saveSelection} isLoading={loading}>
                {L('Use selected variation', 'استخدام التنويع المحدد', 'שימוש בוריאציה שנבחרה')}
              </Button>
            )}
          </div>
          {notice && <p className="text-sm text-muted-foreground">{notice}</p>}
          {error && <p className="text-sm text-destructive">{error}</p>}
        </CardContent>
      </Card>

      {variations.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {variations.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setSelectedId(v.id)}
              className={`rounded-lg border p-2 text-start transition ${
                selectedId === v.id ? 'ring-2 ring-primary' : 'hover:border-primary/50'
              }`}
            >
              <div className="relative mb-2 aspect-square w-full overflow-hidden rounded bg-muted">
                <Image
                  src={v.previewUrl}
                  alt={v.label}
                  fill
                  className="object-cover"
                  unoptimized
                />
              </div>
              <p className="text-sm font-medium">{v.label}</p>
              <p className="text-xs text-muted-foreground">{v.type}</p>
            </button>
          ))}
        </div>
      )}

      {existingImages.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>{L('Current images', 'الصور الحالية', 'תמונות נוכחיות')}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            {existingImages.map((img) => (
              <div key={img.id} className="relative h-20 w-20 overflow-hidden rounded border">
                <Image
                  src={img.thumbnailUrl || img.url}
                  alt=""
                  fill
                  className="object-cover"
                />
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  )
}