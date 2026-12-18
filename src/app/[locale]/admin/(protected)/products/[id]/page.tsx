// @ts-nocheck
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/db'
import { AdminPageGate } from '@/components/admin/AdminPageGate'
import { Button } from '@/components/admin/ui'
import { ProductImageStudio } from './ProductImageStudio'

export default async function ProductEditPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>
}) {
  const { locale, id } = await params
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      images: { orderBy: { sortOrder: 'asc' } },
      category: true,
    },
  })

  if (!product) notFound()

  return (
    <AdminPageGate locale={locale} route="products">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">{product.nameEn}</h1>
            <p className="text-muted-foreground">{product.sku}</p>
          </div>
          <Link href={`/${locale}/admin/products`}>
            <Button variant="outline">Back to products</Button>
          </Link>
        </div>

        <ProductImageStudio
          productId={product.id}
          locale={locale}
          existingImages={product.images}
        />
      </div>
    </AdminPageGate>
  )
}