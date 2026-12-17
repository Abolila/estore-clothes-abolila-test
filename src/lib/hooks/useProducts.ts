/**
 * @fileoverview Product management hook
 * 
 * Provides:
 * - Fetch products with filtering/sorting
 * - Create/update/delete products
 * - Duplicate products
 * - Bulk operations
 * 
 * @module lib/hooks/useProducts
 */

'use client'

import { useState, useCallback } from 'react'

/**
 * Product type definition
 */
export interface Product {
  id: string
  sku: string
  slug: string
  nameAr: string
  nameEn: string
  nameHe: string
  descriptionAr: string | null
  descriptionEn: string | null
  descriptionHe: string | null
  price: number
  compareAtPrice: number | null
  costPrice: number | null
  categoryId: string | null
  status: 'ACTIVE' | 'DRAFT' | 'ARCHIVED'
  isFeatured: boolean
  tags: string | null
  createdAt: string
  updatedAt: string
  images: ProductImage[]
  variants: ProductVariant[]
  category: Category | null
}

export interface ProductImage {
  id: string
  url: string
  thumbnailUrl: string | null
  altText: string | null
  sortOrder: number
  isPrimary: boolean
}

export interface ProductVariant {
  id: string
  sku: string
  size: string | null
  color: string | null
  colorCode: string | null
  price: number | null
  stock: number
  lowStockThreshold: number
  isActive: boolean
}

export interface Category {
  id: string
  nameAr: string
  nameEn: string
  nameHe: string
  slug: string
}

export interface ProductFilters {
  status?: string
  category?: string
  search?: string
  lowStock?: boolean
}

export interface CreateProductData {
  nameAr: string
  nameEn: string
  nameHe: string
  descriptionAr?: string
  descriptionEn?: string
  descriptionHe?: string
  price: number
  compareAtPrice?: number
  costPrice?: number
  categoryId?: string
  status?: string
  isFeatured?: boolean
  tags?: string
  slug?: string
}

/**
 * Product management hook
 * 
 * @example
 * ```tsx
 * const { products, isLoading, fetchProducts, createProduct, deleteProduct } = useProducts()
 * 
 * useEffect(() => {
 *   fetchProducts({ status: 'ACTIVE' })
 * }, [])
 * ```
 */
export function useProducts() {
  const [products, setProducts] = useState<Product[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [total, setTotal] = useState(0)

  /**
   * Fetch products with optional filters
   */
  const fetchProducts = useCallback(async (filters?: ProductFilters) => {
    setIsLoading(true)
    setError(null)

    try {
      const params = new URLSearchParams()
      if (filters?.status) params.set('status', filters.status)
      if (filters?.category) params.set('category', filters.category)
      if (filters?.search) params.set('search', filters.search)
      if (filters?.lowStock) params.set('lowStock', 'true')

      const response = await fetch(`/api/products?${params}`)
      const data = await response.json()

      if (!response.ok) throw new Error(data.error)

      setProducts(data.products)
      setTotal(data.total)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch products')
    } finally {
      setIsLoading(false)
    }
  }, [])

  /**
   * Create a new product
   */
  const createProduct = useCallback(async (data: CreateProductData) => {
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      const result = await response.json()

      if (!response.ok) throw new Error(result.error)

      setProducts((prev) => [result.product, ...prev])
      return result.product
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create product')
      throw err
    } finally {
      setIsLoading(false)
    }
  }, [])

  /**
   * Update an existing product
   */
  const updateProduct = useCallback(async (id: string, data: Partial<CreateProductData>) => {
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch(`/api/products/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      const result = await response.json()

      if (!response.ok) throw new Error(result.error)

      setProducts((prev) =>
        prev.map((p) => (p.id === id ? result.product : p))
      )
      return result.product
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update product')
      throw err
    } finally {
      setIsLoading(false)
    }
  }, [])

  /**
   * Delete a product
   */
  const deleteProduct = useCallback(async (id: string) => {
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch(`/api/products/${id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const result = await response.json()
        throw new Error(result.error)
      }

      setProducts((prev) => prev.filter((p) => p.id !== id))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete product')
      throw err
    } finally {
      setIsLoading(false)
    }
  }, [])

  /**
   * Duplicate a product
   */
  const duplicateProduct = useCallback(async (id: string) => {
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch(`/api/products/${id}/duplicate`, {
        method: 'POST',
      })

      const result = await response.json()

      if (!response.ok) throw new Error(result.error)

      setProducts((prev) => [result.product, ...prev])
      return result.product
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to duplicate product')
      throw err
    } finally {
      setIsLoading(false)
    }
  }, [])

  /**
   * Bulk update product status
   */
  const bulkUpdateStatus = useCallback(async (ids: string[], status: string) => {
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/products/bulk', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids, status }),
      })

      const result = await response.json()

      if (!response.ok) throw new Error(result.error)

      setProducts((prev) =>
        prev.map((p) =>
          ids.includes(p.id) ? { ...p, status: status as Product['status'] } : p
        )
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update products')
      throw err
    } finally {
      setIsLoading(false)
    }
  }, [])

  /**
   * Bulk delete products
   */
  const bulkDelete = useCallback(async (ids: string[]) => {
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/products/bulk', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids }),
      })

      if (!response.ok) {
        const result = await response.json()
        throw new Error(result.error)
      }

      setProducts((prev) => prev.filter((p) => !ids.includes(p.id)))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete products')
      throw err
    } finally {
      setIsLoading(false)
    }
  }, [])

  return {
    products,
    isLoading,
    error,
    total,
    fetchProducts,
    createProduct,
    updateProduct,
    deleteProduct,
    duplicateProduct,
    bulkUpdateStatus,
    bulkDelete,
  }
}
