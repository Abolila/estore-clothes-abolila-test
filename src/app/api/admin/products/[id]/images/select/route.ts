import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { requirePermission } from '@/lib/api-auth'
import { fetchImageAiBuffer } from '@/lib/image-ai-client'
import { processImage } from '@/lib/images'

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requirePermission('products.edit')
  if (auth instanceof NextResponse) return auth

  const product = await prisma.product.findUnique({
    where: { id: params.id },
    include: { images: true },
  })
  if (!product) {
    return NextResponse.json({ error: 'Product not found' }, { status: 404 })
  }

  const body = await request.json()
  const { sessionId, variationId, variationType, isPrimary } = body as {
    sessionId?: string
    variationId?: string
    variationType?: string
    isPrimary?: boolean
  }

  let buffer: Buffer | undefined

  if (sessionId && variationId) {
    const fetched = await fetchImageAiBuffer(
      `/api/variations/${sessionId}/${variationId}`
    )
    if (!fetched.ok || !fetched.buffer) {
      return NextResponse.json(
        {
          error:
            fetched.error ||
            'Could not download selected variation. Is the image service running?',
        },
        { status: 502 }
      )
    }
    buffer = fetched.buffer
  } else if (body.imageBase64 && typeof body.imageBase64 === 'string') {
    buffer = Buffer.from(body.imageBase64, 'base64')
  } else {
    return NextResponse.json(
      { error: 'sessionId+variationId or imageBase64 required' },
      { status: 400 }
    )
  }

  const filename = `variation-${variationType || 'selected'}.jpg`
  const processed = await processImage(buffer, filename, product.id)

  if (isPrimary) {
    await prisma.productImage.updateMany({
      where: { productId: product.id },
      data: { isPrimary: false },
    })
  }

  const image = await prisma.productImage.create({
    data: {
      productId: product.id,
      url: processed.url,
      thumbnailUrl: processed.thumbnailUrl,
      altText: product.nameEn,
      sortOrder: product.images.length,
      isPrimary: Boolean(isPrimary) || product.images.length === 0,
    },
  })

  await prisma.auditLog.create({
    data: {
      userId: auth.user.id,
      action: 'CREATE',
      entity: 'ProductImage',
      entityId: image.id,
      newValue: JSON.stringify({ variationType, url: image.url }),
    },
  })

  return NextResponse.json({ image, processed })
}