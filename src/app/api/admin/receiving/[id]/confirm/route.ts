import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requirePermission } from '@/lib/api-auth'
import { canConfirmLines, getCountProposalStatus } from '@/lib/receiving'
import { receivingInvoiceInclude, serializeReceivingInvoice } from '@/lib/receiving-serialize'

/** Lock confirmed counts for audit. Does not change stock yet. */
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
  if (invoice.status === 'COMMITTED') {
    return NextResponse.json({ error: 'Invoice already committed' }, { status: 400 })
  }
  if (invoice.status === 'CANCELLED') {
    return NextResponse.json({ error: 'Cancelled invoice cannot be confirmed' }, { status: 400 })
  }

  const check = canConfirmLines(invoice.lines)
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: 400 })

  const updated = await prisma.supplierInvoice.update({
    where: { id },
    data: {
      status: 'CONFIRMED',
      confirmedAt: new Date(),
      confirmedById: auth.user.id,
    },
    include: receivingInvoiceInclude,
  })

  return NextResponse.json({
    invoice: serializeReceivingInvoice(updated),
    countStatus: getCountProposalStatus(),
  })
}
