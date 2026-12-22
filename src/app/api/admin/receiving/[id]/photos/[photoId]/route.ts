import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { requirePermission } from '@/lib/api-auth'
import { getCountProposalStatus } from '@/lib/receiving'
import { receivingInvoiceInclude, serializeReceivingInvoice } from '@/lib/receiving-serialize'

const patchSchema = z.object({
  proposedQty: z.number().int().min(0).nullable().optional(),
  proposedType: z.string().trim().max(80).nullable().optional(),
})

/** Staff correction of a photo proposal. Does not commit stock. */
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string; photoId: string }> }
) {
  const auth = await requirePermission('inventory.adjust')
  if (auth instanceof NextResponse) return auth

  const { id, photoId } = await context.params
  const invoice = await prisma.supplierInvoice.findUnique({ where: { id } })
  if (!invoice) return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })
  if (invoice.status === 'COMMITTED' || invoice.status === 'CANCELLED') {
    return NextResponse.json({ error: 'Cannot edit photos on this invoice' }, { status: 400 })
  }

  const photo = await prisma.supplierInvoicePhoto.findFirst({
    where: { id: photoId, invoiceId: id },
  })
  if (!photo) return NextResponse.json({ error: 'Photo not found' }, { status: 404 })

  const parsed = patchSchema.safeParse(await request.json())
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', issues: parsed.error.issues }, { status: 400 })
  }

  await prisma.supplierInvoicePhoto.update({
    where: { id: photoId },
    data: {
      ...(parsed.data.proposedQty !== undefined ? { proposedQty: parsed.data.proposedQty } : {}),
      ...(parsed.data.proposedType !== undefined ? { proposedType: parsed.data.proposedType } : {}),
      proposedSource: 'MANUAL',
    },
  })

  const updated = await prisma.supplierInvoice.findUniqueOrThrow({
    where: { id },
    include: receivingInvoiceInclude,
  })

  return NextResponse.json({
    invoice: serializeReceivingInvoice(updated),
    countStatus: getCountProposalStatus(),
  })
}
