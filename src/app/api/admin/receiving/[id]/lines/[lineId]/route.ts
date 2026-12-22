import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { requirePermission } from '@/lib/api-auth'
import { getCountProposalStatus } from '@/lib/receiving'
import { receivingInvoiceInclude, serializeReceivingInvoice } from '@/lib/receiving-serialize'

const patchSchema = z.object({
  variantId: z.string().nullable().optional(),
  skuHint: z.string().trim().max(100).nullable().optional(),
  productLabel: z.string().trim().max(200).nullable().optional(),
  invoiceQty: z.number().int().min(0).nullable().optional(),
  proposedQty: z.number().int().min(0).nullable().optional(),
  proposedType: z.string().trim().max(80).nullable().optional(),
  proposedSource: z.string().max(40).nullable().optional(),
  confirmedQty: z.number().int().min(0).nullable().optional(),
  note: z.string().max(500).nullable().optional(),
  sortOrder: z.number().int().optional(),
})

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string; lineId: string }> }
) {
  const auth = await requirePermission('inventory.adjust')
  if (auth instanceof NextResponse) return auth

  const { id, lineId } = await context.params
  const invoice = await prisma.supplierInvoice.findUnique({ where: { id } })
  if (!invoice) return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })
  if (invoice.status === 'COMMITTED' || invoice.status === 'CANCELLED') {
    return NextResponse.json({ error: 'Cannot edit lines on this invoice' }, { status: 400 })
  }

  const line = await prisma.supplierReceivingLine.findFirst({
    where: { id: lineId, invoiceId: id },
  })
  if (!line) return NextResponse.json({ error: 'Line not found' }, { status: 404 })

  const parsed = patchSchema.safeParse(await request.json())
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', issues: parsed.error.issues }, { status: 400 })
  }

  const data = parsed.data
  if (data.variantId) {
    const variant = await prisma.productVariant.findUnique({ where: { id: data.variantId } })
    if (!variant) return NextResponse.json({ error: 'Variant not found' }, { status: 400 })
  }

  await prisma.$transaction(async (tx) => {
    await tx.supplierReceivingLine.update({
      where: { id: lineId },
      data: {
        ...(data.variantId !== undefined ? { variantId: data.variantId } : {}),
        ...(data.skuHint !== undefined ? { skuHint: data.skuHint } : {}),
        ...(data.productLabel !== undefined ? { productLabel: data.productLabel } : {}),
        ...(data.invoiceQty !== undefined ? { invoiceQty: data.invoiceQty } : {}),
        ...(data.proposedQty !== undefined ? { proposedQty: data.proposedQty } : {}),
        ...(data.proposedType !== undefined ? { proposedType: data.proposedType } : {}),
        ...(data.proposedSource !== undefined ? { proposedSource: data.proposedSource } : {}),
        ...(data.confirmedQty !== undefined ? { confirmedQty: data.confirmedQty } : {}),
        ...(data.note !== undefined ? { note: data.note } : {}),
        ...(data.sortOrder !== undefined ? { sortOrder: data.sortOrder } : {}),
      },
    })
    if (invoice.status === 'CONFIRMED') {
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

  return NextResponse.json({
    invoice: serializeReceivingInvoice(updated),
    countStatus: getCountProposalStatus(),
  })
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string; lineId: string }> }
) {
  const auth = await requirePermission('inventory.adjust')
  if (auth instanceof NextResponse) return auth

  const { id, lineId } = await context.params
  const invoice = await prisma.supplierInvoice.findUnique({ where: { id } })
  if (!invoice) return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })
  if (invoice.status === 'COMMITTED') {
    return NextResponse.json({ error: 'Cannot delete lines on a committed invoice' }, { status: 400 })
  }

  const line = await prisma.supplierReceivingLine.findFirst({
    where: { id: lineId, invoiceId: id },
  })
  if (!line) return NextResponse.json({ error: 'Line not found' }, { status: 404 })

  await prisma.supplierReceivingLine.delete({ where: { id: lineId } })

  const updated = await prisma.supplierInvoice.findUniqueOrThrow({
    where: { id },
    include: receivingInvoiceInclude,
  })

  return NextResponse.json({
    invoice: serializeReceivingInvoice(updated),
    countStatus: getCountProposalStatus(),
  })
}
