'use client'

import { useCallback, useState } from 'react'
import Image from 'next/image'
import { Button, Card, CardContent, CardHeader, CardTitle } from '@/components/admin/ui'
import { useRouter } from 'next/navigation'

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

export function ProductImageStudio({ productId, existingImages }: Props) {
  const router = useRouter()
  const [file, setFile] = useState<File | null>(null)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [variations, setVariations] = useState<Variation[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const generate = useCallback(async () => {
    if (!file) {
      setError('Choose a product photo first')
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
        setNotice(`Generated ${body.variations.length} variations. Pick one to save.`)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Request failed')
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
        throw new Error(body.error || 'Save failed')
      }
      setNotice('Original image saved.')
      router.refresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed')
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
        throw new Error(body.error || 'Save failed')
      }
      setNotice(`Saved "${selected?.label}" as product image.`)
      router.refresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>AI image variations</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Request 3–5 styles: clean background, enhanced, studio, lifestyle, high contrast. Uses
            the local image service when online; otherwise save the original manually.
          </p>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
          <div className="flex flex-wrap gap-2">
            <Button onClick={generate} isLoading={loading} disabled={!file}>
              Generate variations
            </Button>
            <Button variant="outline" onClick={saveManual} disabled={!file || loading}>
              Save original only
            </Button>
            {selectedId && (
              <Button variant="success" onClick={saveSelection} isLoading={loading}>
                Use selected variation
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
            <CardTitle>Current images</CardTitle>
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