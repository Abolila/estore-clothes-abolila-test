import Link from 'next/link'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/db'
import { AdminPageGate } from '@/components/admin/AdminPageGate'
import { Button } from '@/components/admin/ui'
import { ProductImageStudio } from './ProductImageStudio'
import { ProductAttributesForm } from './ProductAttributesForm'
import { pickLocale } from '@/lib/admin-copy'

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
      translations: true,
      variants: { select: { sku: true }, take: 1, orderBy: { sku: 'asc' } },
      attributeValues: true,
    },
  })

  if (!product) notFound()

  const attr = (key: string) =>
    product.attributeValues.find((a) => a.fieldKey === key)?.value

  return (
    <AdminPageGate locale={locale} route="products">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">
              {product.translations.find((t) => t.locale === locale)?.name
                ?? product.translations.find((t) => t.name)?.name
                ?? product.slug}
            </h1>
            <p className="text-muted-foreground">
              {product.variants[0]?.sku ?? product.slug}
            </p>
          </div>
          <Link href={`/${locale}/admin/products`}>
            <Button variant="outline">{pickLocale(locale, 'Back to products', 'العودة إلى المنتجات', 'חזרה למוצרים')}</Button>
          </Link>
        </div>

        <ProductAttributesForm
          productId={product.id}
          initial={{
            style: attr('style'),
            material: attr('material'),
            fit: attr('fit'),
            season: attr('season'),
            gender: product.gender,
            price: Number(product.price),
            status: product.status,
          }}
        />

        <ProductImageStudio
          productId={product.id}
          locale={locale}
          existingImages={product.images.map((img) => ({
            id: img.id,
            url: img.url,
            thumbnailUrl: img.url,
          }))}
        />
      </div>
    </AdminPageGate>
  )
}
