import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requirePermission } from '@/lib/api-auth'
import { getCountProposalStatus, proposeLineQuantities } from '@/lib/receiving'
import { receivingInvoiceInclude, serializeReceivingInvoice } from '@/lib/receiving-serialize'
import { proposeFromGoodsPhoto, readPublicUpload } from '@/lib/receiving-vision'

/**
 * Propose draft quantities and clothing type.
 * COUNT photos run local CLIP + U²-Net when those files exist.
 * Never invents a quantity or type if the model did not return one.
 */
export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requirePermission('inventory.adjust')
  if (auth instanceof NextResponse) return auth

  const { id } = await context.params
  const invoice = await prisma.supplierInvoice.findUnique({
    where: { id },
    include: { lines: true, photos: { orderBy: { createdAt: 'desc' } } },
  })
  if (!invoice) return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })
  if (invoice.status === 'COMMITTED' || invoice.status === 'CANCELLED') {
    return NextResponse.json({ error: 'Cannot propose counts on this invoice' }, { status: 400 })
  }

  const countStatus = getCountProposalStatus()
  const countPhotos = invoice.photos.filter((p) => p.kind === 'COUNT')
  let photoProposal = null as Awaited<ReturnType<typeof proposeFromGoodsPhoto>> | null

  for (const photo of countPhotos) {
    if (photo.proposedSource === 'MANUAL') {
      photoProposal = {
        ran: true,
        proposedQty: photo.proposedQty,
        proposedType: photo.proposedType,
        typeScore: null,
        proposedSource: 'MANUAL',
        note: photo.proposedNote || 'Staff corrected the photo proposal. Model values were left unchanged.',
        missing: [],
      }
      continue
    }
    const buffer = await readPublicUpload(photo.url)
    if (!buffer) continue
    photoProposal = await proposeFromGoodsPhoto(buffer)
    await prisma.supplierInvoicePhoto.update({
      where: { id: photo.id },
      data: {
        proposedQty: photoProposal.proposedQty,
        proposedType: photoProposal.proposedType,
        proposedSource: photoProposal.proposedSource,
        proposedNote: photoProposal.note,
      },
    })
  }

  const invoiceCopy = proposeLineQuantities(invoice.lines)

  await prisma.$transaction(async (tx) => {
    for (let i = 0; i < invoice.lines.length; i++) {
      const line = invoice.lines[i]
      const copy = invoiceCopy[i]
      const nextQty = photoProposal?.proposedQty ?? copy.proposedQty
      const nextSource = photoProposal?.proposedQty != null
        ? photoProposal.proposedSource
        : copy.proposedSource
      await tx.supplierReceivingLine.update({
        where: { id: line.id },
        data: {
          ...(nextQty != null
            ? { proposedQty: nextQty, proposedSource: nextSource }
            : {}),
          ...(photoProposal?.proposedType
            ? { proposedType: photoProposal.proposedType }
            : {}),
        },
      })
    }
    if (invoice.status === 'DRAFT' || invoice.status === 'CONFIRMED') {
      await tx.supplierInvoice.update({
        where: { id },
        data: { status: 'COUNTING', confirmedAt: null, confirmedById: null },
      })
    }
  })

  const updated = await prisma.supplierInvoice.findUniqueOrThrow({
    where: { id },
    include: receivingInvoiceInclude,
  })

  const note = photoProposal
    ? photoProposal.note
    : countPhotos.length === 0
      ? 'No count photo yet. Photograph newly arrived goods, or copy invoice quantities. Staff must still confirm actual counts.'
      : countStatus.available
        ? 'Count photo could not be read from disk.'
        : countStatus.reason

  return NextResponse.json({
    invoice: serializeReceivingInvoice(updated),
    countStatus,
    photoProposal,
    proposed: true,
    note,
  })
}
