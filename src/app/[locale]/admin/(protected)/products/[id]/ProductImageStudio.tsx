'use client'

import { useCallback, useState } from 'react'
import Image from 'next/image'
import { Button, Card, CardContent, CardHeader, CardTitle } from '@/components/admin/ui'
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

  const generate = useCallback(async () => {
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
  }, [file, productId])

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
          <p className="text-sm text-muted-foreground">
            {L(
              'Request 3–5 styles: clean background, enhanced, studio, lifestyle, high contrast. Uses the local image service when online; otherwise save the original manually.',
              'اطلب 3–5 أنماط: خلفية نظيفة، محسّنة، استوديو، أسلوب حياة، تباين عالٍ. يُستخدم خدمة الصور المحلية عند الاتصال، وإلا احفظ الأصل يدوياً.',
              'בקשו 3–5 סגנונות: רקע נקי, משופר, סטודיו, לייפסטייל, ניגודיות גבוהה. השירות המקומי משמש כשהוא מחובר; אחרת שמרו את המקור ידנית.'
            )}
          </p>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
          <div className="flex flex-wrap gap-2">
            <Button onClick={generate} isLoading={loading} disabled={!file}>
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