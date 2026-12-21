// @ts-nocheck
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { requirePermission } from '@/lib/api-auth'
import { getImageAiBaseUrl, imageAiAuthHeaders } from '@/lib/image-ai-client'

const VARIATION_LABELS: Record<string, string> = {
  clean_bg: 'Clean background',
  enhanced: 'Enhanced',
  studio: 'Studio',
  lifestyle: 'Lifestyle',
  high_contrast: 'High contrast',
}

type Ctx = { params: Promise<{ id: string }> }

export async function POST(request: NextRequest, context: Ctx) {
  const auth = await requirePermission('products.edit')
  if (auth instanceof NextResponse) return auth
  const { id } = await context.params

  const product = await prisma.product.findUnique({
    where: { id },
  })
  if (!product) {
    return NextResponse.json({ error: 'Product not found' }, { status: 404 })
  }

  const form = await request.formData()
  const file = form.get('file')
  if (!file || !(file instanceof Blob)) {
    return NextResponse.json({ error: 'Image file required' }, { status: 400 })
  }

  const base = getImageAiBaseUrl()
  if (!base) {
    return NextResponse.json(
      {
        ok: false,
        serviceAvailable: false,
        error: 'IMAGE_AI_URL is not configured',
        message:
          'Image generation is unavailable: IMAGE_AI_URL is not set on this server. Save the original photo manually.',
        variations: [],
      },
      { status: 503 },
    )
  }
  const outbound = new FormData()
  outbound.append('file', file, 'upload.jpg')
  outbound.append('output_format', 'jpeg')
  outbound.append('quality', '92')

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 60000)

  try {
    const res = await fetch(`${base}/api/variations`, {
      method: 'POST',
      body: outbound,
      signal: controller.signal,
      headers: imageAiAuthHeaders(),
    })
    clearTimeout(timer)

    if (!res.ok) {
      const detail = await res.text().catch(() => '')
      return NextResponse.json(
        {
          ok: false,
          serviceAvailable: true,
          error: detail || 'Variation generation failed',
        },
        { status: 502 }
      )
    }

    const data = (await res.json()) as {
      session_id: string
      original_url: string
      variations: Array<{
        id: string
        type: string
        description: string
        preview_url: string
        url: string
      }>
    }

    const sessionId = data.session_id
    const variations = data.variations.map((v) => ({
      ...v,
      label: VARIATION_LABELS[v.type] || v.type,
      previewUrl: `${base}${v.preview_url}`,
      imageUrl: `${base}${v.url}`,
    }))

    return NextResponse.json({
      ok: true,
      serviceAvailable: true,
      sessionId,
      originalUrl: `${base}${data.original_url}`,
      variations,
    })
  } catch (e) {
    clearTimeout(timer)
    const message =
      e instanceof Error ? e.message : 'Image service unavailable'
    return NextResponse.json({
      ok: false,
      serviceAvailable: false,
      error: message,
      message:
        'AI image service is offline. You can still upload the original image manually.',
      variations: [],
    })
  }
}