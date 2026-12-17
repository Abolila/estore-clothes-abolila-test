/**
 * @fileoverview Products list page
 * 
 * Features:
 * - Table view with sorting
 * - Quick search
 * - Status filter
 * - Bulk actions
 * - Quick duplicate
 * 
 * @module app/[locale]/admin/products/page
 */

import { Suspense } from 'react'
import { getTranslations } from 'next-intl/server'
import { prisma } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { hasPermission } from '@/lib/permissions'
import { AdminPageGate } from '@/components/admin/AdminPageGate'
import { ProductsTable } from './ProductsTable'
import { Button } from '@/components/admin/ui'
import { Plus } from 'lucide-react'
import Link from 'next/link'

interface ProductsPageProps {
  params: { locale: string }
  searchParams: { status?: string; search?: string; page?: string }
}

async function getProducts(filters: {
  status?: string
  search?: string
  page?: number
}) {
  const where: Record<string, unknown> = {}

  if (filters.status && filters.status !== 'ALL') {
    where.status = filters.status
  }

  if (filters.search) {
    where.OR = [
      { nameEn: { contains: filters.search } },
      { nameAr: { contains: filters.search } },
      { sku: { contains: filters.search } },
    ]
  }

  const page = filters.page || 1
  const limit = 20

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: {
        category: true,
        images: { where: { isPrimary: true }, take: 1 },
        variants: { where: { isActive: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.product.count({ where }),
  ])

  return { products, total, page, totalPages: Math.ceil(total / limit) }
}

async function getCategories() {
  return prisma.category.findMany({
    where: { isActive: true },
    orderBy: { nameEn: 'asc' },
  })
}

export default async function ProductsPage({
  params: { locale },
  searchParams,
}: ProductsPageProps) {
  const t = await getTranslations('products')

  const user = await getSession()
  const role = user?.role ?? 'CUSTOMER'
  const canCreate = hasPermission(role, 'products.create')
  const canDelete = hasPermission(role, 'products.delete')

  const [{ products, total, page, totalPages }, categories] = await Promise.all([
    getProducts({
      status: searchParams.status,
      search: searchParams.search,
      page: searchParams.page ? parseInt(searchParams.page) : 1,
    }),
    getCategories(),
  ])

  return (
    <AdminPageGate locale={locale} route="products">
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">{t('title')}</h1>
          <p className="text-muted-foreground">
            {total} {total === 1 ? 'product' : 'products'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {canCreate && (
            <Link href={`/${locale}/admin/products/new`}>
              <Button leftIcon={<Plus className="h-4 w-4" />}>
                {t('addProduct')}
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Products Table */}
      <Suspense fallback={<div>Loading...</div>}>
        <ProductsTable
          products={products}
          categories={categories}
          locale={locale}
          currentStatus={searchParams.status || 'ALL'}
          searchQuery={searchParams.search || ''}
          page={page}
          totalPages={totalPages}
          canDelete={canDelete}
          canDuplicate={canCreate}
        />
      </Suspense>
    </div>
    </AdminPageGate>
  )
}
