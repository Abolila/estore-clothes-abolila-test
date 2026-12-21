import type { Prisma } from '@prisma/client'
import { lineDiscrepancy } from '@/lib/receiving'

type InvoiceWithRelations = Prisma.SupplierInvoiceGetPayload<{
  include: {
    photos: true
    lines: {
      include: {
        variant: {
          include: {
            product: { select: { slug: true; translations: { select: { locale: true; name: true } } } }
          }
        }
      }
    }
    supplier: true
  }
}>

function productName(
  translations: Array<{ locale: string; name: string }>,
  slug: string,
  locale: string
): string {
  return (
    translations.find((t) => t.locale === locale)?.name ||
    translations.find((t) => t.locale === 'en')?.name ||
    slug
  )
}

export function serializeReceivingInvoice(invoice: InvoiceWithRelations, locale = 'en') {
  return {
    id: invoice.id,
    supplierId: invoice.supplierId,
    supplierName: invoice.supplierName,
    invoiceNumber: invoice.invoiceNumber,
    invoiceDate: invoice.invoiceDate?.toISOString() ?? null,
    currency: invoice.currency,
    totalAmount: invoice.totalAmount != null ? Number(invoice.totalAmount) : null,
    notes: invoice.notes,
    status: invoice.status,
    createdById: invoice.createdById,
    confirmedById: invoice.confirmedById,
    confirmedAt: invoice.confirmedAt?.toISOString() ?? null,
    committedAt: invoice.committedAt?.toISOString() ?? null,
    createdAt: invoice.createdAt.toISOString(),
    updatedAt: invoice.updatedAt.toISOString(),
    supplier: invoice.supplier
      ? { id: invoice.supplier.id, name: invoice.supplier.name, phone: invoice.supplier.phone }
      : null,
    photos: invoice.photos.map((p) => ({
      id: p.id,
      url: p.url,
      thumbnailUrl: p.thumbnailUrl,
      kind: p.kind,
      proposedQty: p.proposedQty,
      proposedType: p.proposedType,
      proposedSource: p.proposedSource,
      proposedNote: p.proposedNote,
      createdAt: p.createdAt.toISOString(),
    })),
    lines: invoice.lines
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder || a.createdAt.getTime() - b.createdAt.getTime())
      .map((line) => {
        const discrepancy = lineDiscrepancy({
          invoiceQty: line.invoiceQty,
          proposedQty: line.proposedQty,
          confirmedQty: line.confirmedQty,
        })
        return {
          id: line.id,
          variantId: line.variantId,
          skuHint: line.skuHint,
          productLabel: line.productLabel,
          invoiceQty: line.invoiceQty,
          proposedQty: line.proposedQty,
          proposedType: line.proposedType,
          proposedSource: line.proposedSource,
          confirmedQty: line.confirmedQty,
          discrepancy,
          note: line.note,
          sortOrder: line.sortOrder,
          sku: line.variant?.sku ?? null,
          size: line.variant?.size ?? null,
          color: line.variant?.color ?? null,
          stock: line.variant?.stock ?? null,
          product: line.variant
            ? productName(line.variant.product.translations, line.variant.product.slug, locale)
            : line.productLabel,
        }
      }),
  }
}

export const receivingInvoiceInclude = {
  photos: { orderBy: { createdAt: 'asc' as const } },
  lines: {
    include: {
      variant: {
        include: {
          product: { select: { slug: true, translations: { select: { locale: true, name: true } } } },
        },
      },
    },
  },
  supplier: true,
} satisfies Prisma.SupplierInvoiceInclude
