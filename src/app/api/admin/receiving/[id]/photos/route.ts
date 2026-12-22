import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requirePermission } from '@/lib/api-auth'
import { processUploadImage, validateImage } from '@/lib/images'
import { receivingInvoiceInclude, serializeReceivingInvoice } from '@/lib/receiving-serialize'
import { getCountProposalStatus } from '@/lib/receiving'
import { proposeFromGoodsPhoto } from '@/lib/receiving-vision'

const PHOTO_KINDS = new Set(['INVOICE', 'COUNT'])

/** Upload camera/file photo for a supplier invoice. COUNT photos run local type/count models. */
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requirePermission('inventory.adjust')
  if (auth instanceof NextResponse) return auth

  const { id } = await context.params
  const invoice = await prisma.supplierInvoice.findUnique({ where: { id } })
  if (!invoice) return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })
  if (invoice.status === 'COMMITTED' || invoice.status === 'CANCELLED') {
    return NextResponse.json({ error: 'Cannot add photos to this invoice' }, { status: 400 })
  }

  const form = await request.formData()
  const file = form.get('file')
  const kindRaw = String(form.get('kind') || 'INVOICE').toUpperCase()
  const kind = PHOTO_KINDS.has(kindRaw) ? kindRaw : 'INVOICE'

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'file is required' }, { status: 400 })
  }

  const buffer = Buffer.from(await file.arrayBuffer())
  const validation = validateImage(file.type || 'image/jpeg', buffer.length)
  if (!validation.valid) {
    return NextResponse.json({ error: validation.error }, { status: 400 })
  }

  const processed = await processUploadImage(buffer, file.name || 'invoice.jpg', `invoices/${id}`)

  const proposal = kind === 'COUNT' ? await proposeFromGoodsPhoto(buffer) : null

  await prisma.supplierInvoicePhoto.create({
    data: {
      invoiceId: id,
      url: processed.url,
      thumbnailUrl: processed.thumbnailUrl,
      kind,
      proposedQty: proposal?.proposedQty ?? null,
      proposedType: proposal?.proposedType ?? null,
      proposedSource: proposal?.proposedSource ?? null,
      proposedNote: proposal?.note ?? null,
    },
  })

  if (invoice.status === 'DRAFT') {
    await prisma.supplierInvoice.update({
      where: { id },
      data: { status: 'COUNTING' },
    })
  }

  const updated = await prisma.supplierInvoice.findUniqueOrThrow({
    where: { id },
    include: receivingInvoiceInclude,
  })

  return NextResponse.json({
    invoice: serializeReceivingInvoice(updated),
    countStatus: getCountProposalStatus(),
    photoProposal: proposal,
  })
}
