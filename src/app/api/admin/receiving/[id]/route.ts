import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { requirePermission } from '@/lib/api-auth'
import { getCountProposalStatus } from '@/lib/receiving'
import { receivingInvoiceInclude, serializeReceivingInvoice } from '@/lib/receiving-serialize'

const patchSchema = z.object({
  supplierName: z.string().trim().min(1).max(200).optional(),
  supplierId: z.string().nullable().optional(),
  invoiceNumber: z.string().trim().max(100).nullable().optional(),
  invoiceDate: z.string().datetime().nullable().optional(),
  currency: z.string().trim().max(8).optional(),
  totalAmount: z.number().finite().nonnegative().nullable().optional(),
  notes: z.string().max(2000).nullable().optional(),
  status: z.enum(['DRAFT', 'COUNTING', 'CANCELLED']).optional(),
})

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requirePermission('inventory.view')
  if (auth instanceof NextResponse) return auth

  const { id } = await context.params
  const locale = request.nextUrl.searchParams.get('locale') || 'en'
  const invoice = await prisma.supplierInvoice.findUnique({
    where: { id },
    include: receivingInvoiceInclude,
  })
  if (!invoice) return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })

  return NextResponse.json({
    invoice: serializeReceivingInvoice(invoice, locale),
    countStatus: getCountProposalStatus(),
  })
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requirePermission('inventory.adjust')
  if (auth instanceof NextResponse) return auth

  const { id } = await context.params
  const existing = await prisma.supplierInvoice.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })
  if (existing.status === 'COMMITTED') {
    return NextResponse.json({ error: 'Committed invoices are read-only' }, { status: 400 })
  }

  const parsed = patchSchema.safeParse(await request.json())
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', issues: parsed.error.issues }, { status: 400 })
  }

  const data = parsed.data

  const invoice = await prisma.supplierInvoice.update({
    where: { id },
    data: {
      ...(data.supplierName !== undefined ? { supplierName: data.supplierName } : {}),
      ...(data.supplierId !== undefined ? { supplierId: data.supplierId } : {}),
      ...(data.invoiceNumber !== undefined ? { invoiceNumber: data.invoiceNumber } : {}),
      ...(data.invoiceDate !== undefined
        ? { invoiceDate: data.invoiceDate ? new Date(data.invoiceDate) : null }
        : {}),
      ...(data.currency !== undefined ? { currency: data.currency } : {}),
      ...(data.totalAmount !== undefined ? { totalAmount: data.totalAmount } : {}),
      ...(data.notes !== undefined ? { notes: data.notes } : {}),
      ...(data.status !== undefined ? { status: data.status } : {}),
    },
    include: receivingInvoiceInclude,
  })

  return NextResponse.json({
    invoice: serializeReceivingInvoice(invoice),
    countStatus: getCountProposalStatus(),
  })
}
