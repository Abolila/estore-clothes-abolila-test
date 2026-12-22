/**
 * DB smoke for supplier receiving commit path.
 * Run: pnpm exec tsx scripts/receiving-db-smoke.ts
 */
import { PrismaClient } from '@prisma/client'
import {
  buildStockCommitNote,
  canCommitInvoice,
  canConfirmLines,
  lineDiscrepancy,
} from '../src/lib/receiving'

const prisma = new PrismaClient()

async function main() {
  const product = await prisma.product.create({
    data: {
      slug: `recv-smoke-${Date.now()}`,
      price: 10,
      status: 'ACTIVE',
      translations: {
        create: [
          { locale: 'en', name: 'Receiving Smoke Tee', description: 'test' },
          { locale: 'ar', name: 'تيشيرت اختبار استلام', description: 'اختبار' },
          { locale: 'he', name: 'חולצת בדיקת קליטה', description: 'בדיקה' },
        ],
      },
      variants: {
        create: [{ sku: `RECV-SKU-${Date.now()}`, size: 'M', color: 'black', stock: 3 }],
      },
    },
    include: { variants: true },
  })
  const variant = product.variants[0]
  const before = variant.stock

  const invoice = await prisma.supplierInvoice.create({
    data: {
      supplierName: 'Smoke Supplier',
      invoiceNumber: 'SMK-1',
      status: 'COUNTING',
      photos: {
        create: [{ url: '/uploads/invoices/smoke.webp', kind: 'INVOICE' }],
      },
      lines: {
        create: [
          {
            variantId: variant.id,
            invoiceQty: 5,
            proposedQty: 5,
            proposedSource: 'INVOICE_COPY',
            confirmedQty: 4,
            sortOrder: 0,
          },
        ],
      },
    },
    include: { lines: true },
  })

  const line = invoice.lines[0]
  const disc = lineDiscrepancy({
    invoiceQty: line.invoiceQty,
    proposedQty: line.proposedQty,
    confirmedQty: line.confirmedQty,
  })
  if (disc !== -1) throw new Error(`expected discrepancy -1 got ${disc}`)

  const confirmOk = canConfirmLines(invoice.lines)
  if (!confirmOk.ok) throw new Error(confirmOk.error)

  await prisma.supplierInvoice.update({
    where: { id: invoice.id },
    data: { status: 'CONFIRMED', confirmedAt: new Date() },
  })

  const commitOk = canCommitInvoice('CONFIRMED')
  if (!commitOk.ok) throw new Error(commitOk.error)

  const note = buildStockCommitNote(invoice.id, invoice.invoiceNumber)
  await prisma.$transaction(async (tx) => {
    await tx.productVariant.update({
      where: { id: variant.id },
      data: { stock: { increment: line.confirmedQty! } },
    })
    await tx.stockLog.create({
      data: {
        variantId: variant.id,
        quantity: line.confirmedQty!,
        reason: 'RECEIVING',
        note,
      },
    })
    await tx.supplierInvoice.update({
      where: { id: invoice.id },
      data: { status: 'COMMITTED', committedAt: new Date() },
    })
  })

  const after = await prisma.productVariant.findUniqueOrThrow({ where: { id: variant.id } })
  if (after.stock !== before + 4) {
    throw new Error(`stock expected ${before + 4} got ${after.stock}`)
  }

  const log = await prisma.stockLog.findFirst({
    where: { variantId: variant.id, reason: 'RECEIVING' },
    orderBy: { createdAt: 'desc' },
  })
  if (!log || log.quantity !== 4) throw new Error('missing RECEIVING stock log')

  // cleanup
  await prisma.supplierInvoice.delete({ where: { id: invoice.id } })
  await prisma.product.delete({ where: { id: product.id } })

  console.log('receiving-db-smoke: ok')
}

main()
  .catch((err) => {
    console.error('receiving-db-smoke FAIL', err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
