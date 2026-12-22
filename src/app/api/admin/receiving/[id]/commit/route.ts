import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requirePermission } from '@/lib/api-auth'
import {
  buildStockCommitNote,
  canCommitInvoice,
  canConfirmLines,
  getCountProposalStatus,
} from '@/lib/receiving'
import { receivingInvoiceInclude, serializeReceivingInvoice } from '@/lib/receiving-serialize'

/**
 * Commit confirmed receiving quantities to variant stock + StockLog (RECEIVING).
 * Idempotent: refuses if already COMMITTED.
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

  const statusCheck = canCommitInvoice(invoice.status)
  if (!statusCheck.ok) return NextResponse.json({ error: statusCheck.error }, { status: 400 })

  const lineCheck = canConfirmLines(invoice.lines)
  if (!lineCheck.ok) return NextResponse.json({ error: lineCheck.error }, { status: 400 })

  const note = buildStockCommitNote(invoice.id, invoice.invoiceNumber)

  try {
    await prisma.$transaction(async (tx) => {
      // Re-check status inside the transaction to avoid double-commit races
      const locked = await tx.supplierInvoice.findUnique({ where: { id } })
      if (!locked || locked.status !== 'CONFIRMED') {
        throw new Error('NOT_CONFIRMED')
      }

      for (const line of invoice.lines) {
        const qty = line.confirmedQty!
        if (qty === 0) continue
        await tx.productVariant.update({
          where: { id: line.variantId! },
          data: { stock: { increment: qty } },
        })
        await tx.stockLog.create({
          data: {
            variantId: line.variantId!,
            quantity: qty,
            reason: 'RECEIVING',
            note: `${note} · line ${line.id} · invoiceQty=${line.invoiceQty ?? '—'} confirmed=${qty}`,
            userId: auth.user.id,
          },
        })
      }

      await tx.supplierInvoice.update({
        where: { id },
        data: {
          status: 'COMMITTED',
          committedAt: new Date(),
        },
      })
    })
  } catch (err) {
    if (err instanceof Error && err.message === 'NOT_CONFIRMED') {
      return NextResponse.json(
        { error: 'Confirm actual counts before committing stock' },
        { status: 400 }
      )
    }
    throw err
  }

  const updated = await prisma.supplierInvoice.findUniqueOrThrow({
    where: { id },
    include: receivingInvoiceInclude,
  })

  return NextResponse.json({
    invoice: serializeReceivingInvoice(updated),
    countStatus: getCountProposalStatus(),
  })
}
