import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { requirePermission } from '@/lib/api-auth'
import { getCountProposalStatus } from '@/lib/receiving'
import { receivingInvoiceInclude, serializeReceivingInvoice } from '@/lib/receiving-serialize'

const createSchema = z.object({
  supplierName: z.string().trim().min(1).max(200),
  supplierId: z.string().optional().nullable(),
  invoiceNumber: z.string().trim().max(100).optional().nullable(),
  invoiceDate: z.string().datetime().optional().nullable(),
  currency: z.string().trim().max(8).optional(),
  totalAmount: z.number().finite().nonnegative().optional().nullable(),
  notes: z.string().max(2000).optional().nullable(),
})

/** List supplier invoices + honest count-model status. */
export async function GET(request: NextRequest) {
  const auth = await requirePermission('inventory.view')
  if (auth instanceof NextResponse) return auth

  const sp = request.nextUrl.searchParams
  const status = sp.get('status')?.trim()
  const locale = sp.get('locale') || 'en'
  const q = sp.get('q')?.trim()

  const invoices = await prisma.supplierInvoice.findMany({
    where: {
      ...(status ? { status: status as never } : {}),
      ...(q
        ? {
            OR: [
              { supplierName: { contains: q, mode: 'insensitive' } },
              { invoiceNumber: { contains: q, mode: 'insensitive' } },
            ],
          }
        : {}),
    },
    include: receivingInvoiceInclude,
    orderBy: { createdAt: 'desc' },
    take: 100,
  })

  return NextResponse.json({
    invoices: invoices.map((inv) => serializeReceivingInvoice(inv, locale)),
    countStatus: getCountProposalStatus(),
  })
}

/** Create a draft supplier invoice (metadata only; photos/lines added next). */
export async function POST(request: NextRequest) {
  const auth = await requirePermission('inventory.adjust')
  if (auth instanceof NextResponse) return auth

  const parsed = createSchema.safeParse(await request.json())
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', issues: parsed.error.issues }, { status: 400 })
  }

  const data = parsed.data
  let supplierId = data.supplierId || null
  if (supplierId) {
    const existing = await prisma.supplier.findUnique({ where: { id: supplierId } })
    if (!existing) supplierId = null
  }

  // Upsert a lightweight supplier record by name when none selected
  if (!supplierId && data.supplierName) {
    const byName = await prisma.supplier.findFirst({
      where: { name: { equals: data.supplierName, mode: 'insensitive' } },
    })
    if (byName) {
      supplierId = byName.id
    } else {
      const created = await prisma.supplier.create({
        data: { name: data.supplierName },
      })
      supplierId = created.id
    }
  }

  const invoice = await prisma.supplierInvoice.create({
    data: {
      supplierId,
      supplierName: data.supplierName,
      invoiceNumber: data.invoiceNumber || null,
      invoiceDate: data.invoiceDate ? new Date(data.invoiceDate) : null,
      currency: data.currency || 'ILS',
      totalAmount: data.totalAmount ?? null,
      notes: data.notes || null,
      status: 'DRAFT',
      createdById: auth.user.id,
    },
    include: receivingInvoiceInclude,
  })

  return NextResponse.json(
    { invoice: serializeReceivingInvoice(invoice), countStatus: getCountProposalStatus() },
    { status: 201 }
  )
}
