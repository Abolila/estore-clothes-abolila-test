import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { requirePermission } from '@/lib/api-auth'
import { getCountProposalStatus, proposeLineQuantities } from '@/lib/receiving'
import { receivingInvoiceInclude, serializeReceivingInvoice } from '@/lib/receiving-serialize'

const lineSchema = z.object({
  variantId: z.string().optional().nullable(),
  skuHint: z.string().trim().max(100).optional().nullable(),
  productLabel: z.string().trim().max(200).optional().nullable(),
  invoiceQty: z.number().int().min(0).optional().nullable(),
  proposedQty: z.number().int().min(0).optional().nullable(),
  proposedType: z.string().trim().max(80).optional().nullable(),
  confirmedQty: z.number().int().min(0).optional().nullable(),
  note: z.string().max(500).optional().nullable(),
  sortOrder: z.number().int().optional(),
})

const bodySchema = z.object({
  lines: z.array(lineSchema).min(1).max(200),
  replace: z.boolean().optional(),
  proposeFromInvoice: z.boolean().optional(),
})

/** Add or replace receiving lines matched to catalog variants. */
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
    return NextResponse.json({ error: 'Cannot edit lines on this invoice' }, { status: 400 })
  }

  const parsed = bodySchema.safeParse(await request.json())
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', issues: parsed.error.issues }, { status: 400 })
  }

  const { lines, replace, proposeFromInvoice } = parsed.data
  const variantIds = lines.map((l) => l.variantId).filter((v): v is string => Boolean(v))
  if (variantIds.length) {
    const found = await prisma.productVariant.findMany({
      where: { id: { in: variantIds } },
      select: { id: true, sku: true },
    })
    if (found.length !== new Set(variantIds).size) {
      return NextResponse.json({ error: 'One or more variants were not found' }, { status: 400 })
    }
  }

  const proposals = proposeFromInvoice ? proposeLineQuantities(lines) : null

  await prisma.$transaction(async (tx) => {
    if (replace) {
      await tx.supplierReceivingLine.deleteMany({ where: { invoiceId: id } })
    }
    const maxSort = replace
      ? -1
      : (
          await tx.supplierReceivingLine.aggregate({
            where: { invoiceId: id },
            _max: { sortOrder: true },
          })
        )._max.sortOrder ?? -1

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      const proposal = proposals?.[i]
      await tx.supplierReceivingLine.create({
        data: {
          invoiceId: id,
          variantId: line.variantId || null,
          skuHint: line.skuHint || null,
          productLabel: line.productLabel || null,
          invoiceQty: line.invoiceQty ?? null,
          proposedQty: proposal?.proposedQty ?? line.proposedQty ?? null,
          proposedType: line.proposedType || null,
          proposedSource: proposal?.proposedSource ?? null,
          confirmedQty: line.confirmedQty ?? null,
          note: line.note || null,
          sortOrder: line.sortOrder ?? maxSort + 1 + i,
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

  return NextResponse.json({
    invoice: serializeReceivingInvoice(updated),
    countStatus: getCountProposalStatus(),
  })
}
