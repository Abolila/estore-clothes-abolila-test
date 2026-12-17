/**
 * @fileoverview Order management hook
 * 
 * Provides:
 * - Fetch orders with filtering/sorting
 * - Update order status
 * - Order timeline management
 * - Print/export functionality
 * 
 * @module lib/hooks/useOrders
 */

'use client'

import { useState, useCallback } from 'react'

/**
 * Order type definition
 */
export interface Order {
  id: string
  orderNumber: string
  status: OrderStatus
  customerName: string
  customerEmail: string | null
  customerPhone: string
  shippingAddress: string
  shippingCity: string
  shippingZone: string | null
  deliveryCompany: string | null
  trackingNumber: string | null
  subtotal: number
  shippingCost: number
  tax: number
  discount: number
  total: number
  paymentMethod: string
  paymentStatus: string
  notes: string | null
  internalNotes: string | null
  cancelReason: string | null
  returnReason: string | null
  returnStatus: string | null
  refundStatus: string | null
  refundAmount: number | null
  expectedDeliveryDate: string | null
  sentToDeliveryAt: string | null
  deliveredAt: string | null
  createdAt: string
  updatedAt: string
  items: OrderItem[]
  statusHistory: OrderStatusHistory[]
}

export interface OrderItem {
  id: string
  productId: string
  variantId: string | null
  nameAr: string
  nameEn: string
  nameHe: string
  size: string | null
  color: string | null
  price: number
  quantity: number
  total: number
  product?: {
    images: { url: string; isPrimary: boolean }[]
  }
}

export interface OrderStatusHistory {
  id: string
  status: string
  note: string | null
  userId: string | null
  createdAt: string
}

export type OrderStatus =
  | 'NEW'
  | 'CONFIRMED'
  | 'PREPARING'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'RETURNED'

export interface OrderFilters {
  status?: string
  search?: string
  dateFrom?: string
  dateTo?: string
}

/**
 * Order management hook
 * 
 * @example
 * ```tsx
 * const { orders, isLoading, fetchOrders, updateStatus } = useOrders()
 * 
 * useEffect(() => {
 *   fetchOrders({ status: 'NEW' })
 * }, [])
 * ```
 */
export function useOrders() {
  const [orders, setOrders] = useState<Order[]>([])
  const [currentOrder, setCurrentOrder] = useState<Order | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [total, setTotal] = useState(0)

  /**
   * Fetch orders with optional filters
   */
  const fetchOrders = useCallback(async (filters?: OrderFilters) => {
    setIsLoading(true)
    setError(null)

    try {
      const params = new URLSearchParams()
      if (filters?.status) params.set('status', filters.status)
      if (filters?.search) params.set('search', filters.search)
      if (filters?.dateFrom) params.set('dateFrom', filters.dateFrom)
      if (filters?.dateTo) params.set('dateTo', filters.dateTo)

      const response = await fetch(`/api/orders?${params}`)
      const data = await response.json()

      if (!response.ok) throw new Error(data.error)

      setOrders(data.orders)
      setTotal(data.total)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch orders')
    } finally {
      setIsLoading(false)
    }
  }, [])

  /**
   * Fetch a single order by ID
   */
  const fetchOrder = useCallback(async (id: string) => {
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch(`/api/orders/${id}`)
      const data = await response.json()

      if (!response.ok) throw new Error(data.error)

      setCurrentOrder(data.order)
      return data.order
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch order')
      throw err
    } finally {
      setIsLoading(false)
    }
  }, [])

  /**
   * Update order status
   */
  const updateStatus = useCallback(
    async (id: string, status: OrderStatus, note?: string) => {
      setIsLoading(true)
      setError(null)

      try {
        const response = await fetch(`/api/orders/${id}/status`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status, note }),
        })

        const data = await response.json()

        if (!response.ok) throw new Error(data.error)

        // Update local state
        setOrders((prev) =>
          prev.map((o) => (o.id === id ? { ...o, status } : o))
        )

        if (currentOrder?.id === id) {
          setCurrentOrder({ ...currentOrder, status })
        }

        return data.order
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to update status')
        throw err
      } finally {
        setIsLoading(false)
      }
    },
    [currentOrder]
  )

  /**
   * Update order details
   */
  const updateOrder = useCallback(
    async (id: string, data: Partial<Order>) => {
      setIsLoading(true)
      setError(null)

      try {
        const response = await fetch(`/api/orders/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        })

        const result = await response.json()

        if (!response.ok) throw new Error(result.error)

        setOrders((prev) =>
          prev.map((o) => (o.id === id ? result.order : o))
        )

        if (currentOrder?.id === id) {
          setCurrentOrder(result.order)
        }

        return result.order
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to update order')
        throw err
      } finally {
        setIsLoading(false)
      }
    },
    [currentOrder]
  )

  /**
   * Cancel an order
   */
  const cancelOrder = useCallback(
    async (id: string, reason: string) => {
      return updateStatus(id, 'CANCELLED', reason)
    },
    [updateStatus]
  )

  /**
   * Process a return
   */
  const processReturn = useCallback(
    async (id: string, reason: string, refundAmount?: number) => {
      setIsLoading(true)
      setError(null)

      try {
        const response = await fetch(`/api/orders/${id}/return`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reason, refundAmount }),
        })

        const data = await response.json()

        if (!response.ok) throw new Error(data.error)

        setOrders((prev) =>
          prev.map((o) => (o.id === id ? data.order : o))
        )

        if (currentOrder?.id === id) {
          setCurrentOrder(data.order)
        }

        return data.order
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to process return')
        throw err
      } finally {
        setIsLoading(false)
      }
    },
    [currentOrder]
  )

  return {
    orders,
    currentOrder,
    isLoading,
    error,
    total,
    fetchOrders,
    fetchOrder,
    updateStatus,
    updateOrder,
    cancelOrder,
    processReturn,
  }
}
