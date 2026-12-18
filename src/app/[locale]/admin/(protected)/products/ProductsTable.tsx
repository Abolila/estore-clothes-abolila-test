/**
 * @fileoverview Products table component with actions
 * 
 * @module app/[locale]/admin/products/ProductsTable
 */

// @ts-nocheck
'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import Image from 'next/image'
import Link from 'next/link'
import {
  Search,
  Edit,
  Copy,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { Button, Input, Badge, Select, ConfirmModal } from '@/components/admin/ui'
import { formatPrice, PRODUCT_STATUSES } from '@/lib/utils'

interface Product {
  id: string
  sku: string
  slug: string
  nameAr: string
  nameEn: string
  nameHe: string
  price: number
  status: string
  category: { nameEn: string } | null
  images: { url: string }[]
  variants: { stock: number }[]
}

interface Category {
  id: string
  nameEn: string
}

interface ProductsTableProps {
  products: Product[]
  categories: Category[]
  locale: string
  currentStatus: string
  searchQuery: string
  page: number
  totalPages: number
  canDelete?: boolean
  canDuplicate?: boolean
}

export function ProductsTable({
  products,
  categories,
  locale,
  currentStatus,
  searchQuery,
  page,
  totalPages,
  canDelete = false,
  canDuplicate = false,
}: ProductsTableProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [search, setSearch] = useState(searchQuery)
  const [bulkPrice, setBulkPrice] = useState('')
  const [bulkCategoryId, setBulkCategoryId] = useState('')
  const [deleteModal, setDeleteModal] = useState<{ open: boolean; id?: string }>({
    open: false,
  })
  const [, startTransition] = useTransition()

  const router = useRouter()
  const t = useTranslations('products')

  const statusOptions = [
    { value: 'ALL', label: 'All Status' },
    { value: 'ACTIVE', label: t('active') },
    { value: 'DRAFT', label: t('draft') },
    { value: 'ARCHIVED', label: t('archived') },
  ]

  const handleSearch = () => {
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    if (currentStatus !== 'ALL') params.set('status', currentStatus)
    router.push(`/${locale}/admin/products?${params}`)
  }

  const handleStatusFilter = (status: string) => {
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    if (status !== 'ALL') params.set('status', status)
    router.push(`/${locale}/admin/products?${params}`)
  }

  const handleDuplicate = async (id: string) => {
    try {
      const response = await fetch(`/api/products/${id}/duplicate`, {
        method: 'POST',
      })
      if (response.ok) {
        startTransition(() => {
          router.refresh()
        })
      }
    } catch (error) {
      console.error('Duplicate failed:', error)
    }
  }

  const handleDelete = async () => {
    if (!deleteModal.id) return

    try {
      const response = await fetch(`/api/products/${deleteModal.id}`, {
        method: 'DELETE',
      })
      if (response.ok) {
        setDeleteModal({ open: false })
        startTransition(() => {
          router.refresh()
        })
      }
    } catch (error) {
      console.error('Delete failed:', error)
    }
  }

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return

    try {
      const response = await fetch('/api/products/bulk', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds }),
      })
      if (response.ok) {
        setSelectedIds([])
        startTransition(() => {
          router.refresh()
        })
      }
    } catch (error) {
      console.error('Bulk delete failed:', error)
    }
  }

  const handleBulkStatusChange = async (status: string) => {
    if (selectedIds.length === 0) return

    try {
      const response = await fetch('/api/products/bulk', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds, status }),
      })
      if (response.ok) {
        setSelectedIds([])
        startTransition(() => {
          router.refresh()
        })
      }
    } catch (error) {
      console.error('Bulk update failed:', error)
    }
  }

  const handleBulkPrice = async () => {
    if (selectedIds.length === 0 || !bulkPrice) return
    const price = Number(bulkPrice)
    if (!Number.isFinite(price) || price < 0) return
    try {
      const response = await fetch('/api/products/bulk', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds, price }),
      })
      if (response.ok) {
        setSelectedIds([])
        setBulkPrice('')
        startTransition(() => router.refresh())
      }
    } catch (error) {
      console.error('Bulk price failed:', error)
    }
  }

  const handleBulkCategory = async () => {
    if (selectedIds.length === 0 || !bulkCategoryId) return
    try {
      const response = await fetch('/api/products/bulk', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds, categoryId: bulkCategoryId }),
      })
      if (response.ok) {
        setSelectedIds([])
        setBulkCategoryId('')
        startTransition(() => router.refresh())
      }
    } catch (error) {
      console.error('Bulk category failed:', error)
    }
  }

  const toggleSelectAll = () => {
    if (selectedIds.length === products.length) {
      setSelectedIds([])
    } else {
      setSelectedIds(products.map((p) => p.id))
    }
  }

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    )
  }

  const getTotalStock = (variants: { stock: number }[]) => {
    return variants.reduce((sum, v) => sum + v.stock, 0)
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex flex-1 items-center gap-2">
          <Input
            placeholder={t('name') + ', SKU...'}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            leftIcon={<Search className="h-4 w-4" />}
            className="max-w-xs"
          />
          <Button variant="outline" onClick={handleSearch}>
            Search
          </Button>
        </div>

        <Select
          options={statusOptions}
          value={currentStatus}
          onChange={(e) => handleStatusFilter(e.target.value)}
          className="w-40"
        />
      </div>

      {/* Bulk Actions */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg bg-muted p-3">
          <span className="text-sm font-medium">
            {selectedIds.length} selected
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleBulkStatusChange('ACTIVE')}
          >
            Activate
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleBulkStatusChange('DRAFT')}
          >
            Deactivate
          </Button>
          <Input
            type="number"
            placeholder="New price"
            value={bulkPrice}
            onChange={(e) => setBulkPrice(e.target.value)}
            className="w-28"
          />
          <Button variant="outline" size="sm" onClick={handleBulkPrice}>
            Set price
          </Button>
          <Select
            options={[
              { value: '', label: 'Move category…' },
              ...categories.map((c) => ({ value: c.id, label: c.nameEn })),
            ]}
            value={bulkCategoryId}
            onChange={(e) => setBulkCategoryId(e.target.value)}
            className="w-44"
          />
          <Button variant="outline" size="sm" onClick={handleBulkCategory}>
            Move
          </Button>
          {canDelete && (
            <Button
              variant="destructive"
              size="sm"
              onClick={handleBulkDelete}
            >
              Delete Selected
            </Button>
          )}
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full">
          <thead className="bg-muted/50">
            <tr>
              <th className="w-12 px-4 py-3">
                <input
                  type="checkbox"
                  checked={selectedIds.length === products.length && products.length > 0}
                  onChange={toggleSelectAll}
                  className="rounded border-gray-300"
                />
              </th>
              <th className="px-4 py-3 text-start text-sm font-medium text-muted-foreground">
                Product
              </th>
              <th className="px-4 py-3 text-start text-sm font-medium text-muted-foreground">
                SKU
              </th>
              <th className="px-4 py-3 text-start text-sm font-medium text-muted-foreground">
                Category
              </th>
              <th className="px-4 py-3 text-start text-sm font-medium text-muted-foreground">
                Price
              </th>
              <th className="px-4 py-3 text-start text-sm font-medium text-muted-foreground">
                Stock
              </th>
              <th className="px-4 py-3 text-start text-sm font-medium text-muted-foreground">
                Status
              </th>
              <th className="w-20 px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {products.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-muted-foreground">
                  No products found
                </td>
              </tr>
            ) : (
              products.map((product) => {
                const totalStock = getTotalStock(product.variants)
                const stockStatus =
                  totalStock === 0
                    ? 'outOfStock'
                    : totalStock <= 10
                    ? 'lowStock'
                    : 'inStock'

                return (
                  <tr key={product.id} className="border-t hover:bg-muted/30">
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(product.id)}
                        onChange={() => toggleSelect(product.id)}
                        className="rounded border-gray-300"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 overflow-hidden rounded bg-muted">
                          {product.images[0] ? (
                            <Image
                              src={product.images[0].url}
                              alt={product.nameEn}
                              width={40}
                              height={40}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
                              No img
                            </div>
                          )}
                        </div>
                        <div>
                          <p className="font-medium">{product.nameEn}</p>
                          <p className="text-xs text-muted-foreground">
                            {product.nameAr}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm">{product.sku}</td>
                    <td className="px-4 py-3 text-sm">
                      {product.category?.nameEn || '-'}
                    </td>
                    <td className="px-4 py-3 text-sm font-medium">
                      {formatPrice(product.price, locale)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          stockStatus === 'outOfStock'
                            ? 'destructive'
                            : stockStatus === 'lowStock'
                            ? 'warning'
                            : 'success'
                        }
                      >
                        {totalStock}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          product.status === 'ACTIVE'
                            ? 'success'
                            : product.status === 'DRAFT'
                            ? 'secondary'
                            : 'destructive'
                        }
                      >
                        {PRODUCT_STATUSES[product.status as keyof typeof PRODUCT_STATUSES]?.label || product.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <Link href={`/${locale}/admin/products/${product.id}`}>
                          <Button variant="ghost" size="icon" title="Edit">
                            <Edit className="h-4 w-4" />
                          </Button>
                        </Link>
                        {canDuplicate && (
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Duplicate"
                            onClick={() => handleDuplicate(product.id)}
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                        )}
                        {canDelete && (
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Delete"
                            onClick={() => setDeleteModal({ open: true, id: product.id })}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Page {page} of {totalPages}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              disabled={page <= 1}
              onClick={() => {
                const params = new URLSearchParams()
                if (search) params.set('search', search)
                if (currentStatus !== 'ALL') params.set('status', currentStatus)
                params.set('page', String(page - 1))
                router.push(`/${locale}/admin/products?${params}`)
              }}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              disabled={page >= totalPages}
              onClick={() => {
                const params = new URLSearchParams()
                if (search) params.set('search', search)
                if (currentStatus !== 'ALL') params.set('status', currentStatus)
                params.set('page', String(page + 1))
                router.push(`/${locale}/admin/products?${params}`)
              }}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModal.open}
        onClose={() => setDeleteModal({ open: false })}
        onConfirm={handleDelete}
        title="Delete Product"
        message="Are you sure you want to delete this product? This action cannot be undone."
        confirmText="Delete"
        variant="destructive"
      />
    </div>
  )
}
