import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requirePermission } from '@/lib/api-auth'
import { getCountProposalStatus, proposeLineQuantities } from '@/lib/receiving'
import { receivingInvoiceInclude, serializeReceivingInvoice } from '@/lib/receiving-serialize'

/**
 * Propose draft quantities honestly.
 * Without a count model: copies invoiceQty as INVOICE_COPY — never invents vision counts.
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
    include: { lines: true },
  })
  if (!invoice) return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })
  if (invoice.status === 'COMMITTED' || invoice.status === 'CANCELLED') {
    return NextResponse.json({ error: 'Cannot propose counts on this invoice' }, { status: 400 })
  }

  const countStatus = getCountProposalStatus()
  const proposals = proposeLineQuantities(invoice.lines)

  await prisma.$transaction(async (tx) => {
    for (let i = 0; i < invoice.lines.length; i++) {
      const line = invoice.lines[i]
      const proposal = proposals[i]
      if (proposal.proposedQty == null) continue
      await tx.supplierReceivingLine.update({
        where: { id: line.id },
        data: {
          proposedQty: proposal.proposedQty,
          proposedSource: proposal.proposedSource,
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
    countStatus,
    proposed: true,
    note: countStatus.available
      ? 'Proposed from local count model'
      : 'No vision count model available — filled proposed qty from invoice qty where present. Staff must still confirm actual counts.',
  })
}
