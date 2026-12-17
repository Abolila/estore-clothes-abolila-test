/**
 * @fileoverview Order status change buttons component
 * 
 * @module app/[locale]/admin/orders/[id]/OrderStatusButtons
 */

'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Modal, Input } from '@/components/admin/ui'
import {
  CheckCircle,
  Package,
  Truck,
  Check,
  XCircle,
  RotateCcw,
} from 'lucide-react'

interface OrderStatusButtonsProps {
  orderId: string
  currentStatus: string
  locale: string
}

const STATUS_WORKFLOW = {
  NEW: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['OUT_FOR_DELIVERY', 'CANCELLED'],
  OUT_FOR_DELIVERY: ['DELIVERED', 'CANCELLED', 'RETURNED'],
  DELIVERED: ['RETURNED'],
}

const STATUS_CONFIG: Record<string, { label: string; icon: typeof CheckCircle; color: string }> = {
  CONFIRMED: { label: 'Confirm Order', icon: CheckCircle, color: 'bg-indigo-600 hover:bg-indigo-700' },
  PREPARING: { label: 'Start Preparing', icon: Package, color: 'bg-yellow-600 hover:bg-yellow-700' },
  OUT_FOR_DELIVERY: { label: 'Send to Delivery', icon: Truck, color: 'bg-purple-600 hover:bg-purple-700' },
  DELIVERED: { label: 'Mark Delivered', icon: Check, color: 'bg-green-600 hover:bg-green-700' },
  CANCELLED: { label: 'Cancel Order', icon: XCircle, color: 'bg-red-600 hover:bg-red-700' },
  RETURNED: { label: 'Process Return', icon: RotateCcw, color: 'bg-orange-600 hover:bg-orange-700' },
}

export function OrderStatusButtons({
  orderId,
  currentStatus,
}: OrderStatusButtonsProps) {
  const [cancelModal, setCancelModal] = useState(false)
  const [cancelReason, setCancelReason] = useState('')
  const [returnModal, setReturnModal] = useState(false)
  const [returnReason, setReturnReason] = useState('')
  const [failedDeliveryReason, setFailedDeliveryReason] = useState('')
  const [isPending, startTransition] = useTransition()

  const router = useRouter()

  const allowedStatuses = STATUS_WORKFLOW[currentStatus as keyof typeof STATUS_WORKFLOW] || []

  const handleStatusChange = async (
    newStatus: string,
    note?: string,
    extra?: { returnReason?: string; failedDeliveryReason?: string }
  ) => {
    try {
      const response = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: newStatus,
          note,
          ...extra,
        }),
      })

      if (response.ok) {
        startTransition(() => {
          router.refresh()
        })
      }
    } catch (error) {
      console.error('Status change failed:', error)
    }
  }

  const handleCancel = () => {
    if (!cancelReason.trim()) return
    handleStatusChange('CANCELLED', cancelReason)
    setCancelModal(false)
    setCancelReason('')
  }

  const handleReturn = () => {
    if (!returnReason.trim()) return
    handleStatusChange('RETURNED', returnReason, {
      returnReason,
      failedDeliveryReason: failedDeliveryReason.trim() || undefined,
    })
    setReturnModal(false)
    setReturnReason('')
    setFailedDeliveryReason('')
  }

  if (allowedStatuses.length === 0) {
    return (
      <div className="rounded-lg border bg-muted/50 p-4 text-center text-muted-foreground">
        This order has reached its final status.
      </div>
    )
  }

  return (
    <>
      <div className="flex flex-wrap gap-3 rounded-lg border bg-card p-4">
        <span className="flex items-center text-sm text-muted-foreground">
          Change status to:
        </span>
        {allowedStatuses.map((status) => {
          const config = STATUS_CONFIG[status]
          if (!config) return null

          const Icon = config.icon

          if (status === 'CANCELLED') {
            return (
              <Button
                key={status}
                variant="outline"
                className="border-red-200 text-red-600 hover:bg-red-50"
                onClick={() => setCancelModal(true)}
                disabled={isPending}
                leftIcon={<Icon className="h-4 w-4" />}
              >
                {config.label}
              </Button>
            )
          }

          if (status === 'RETURNED') {
            return (
              <Button
                key={status}
                variant="outline"
                className="border-orange-200 text-orange-600 hover:bg-orange-50"
                onClick={() => setReturnModal(true)}
                disabled={isPending}
                leftIcon={<Icon className="h-4 w-4" />}
              >
                {config.label}
              </Button>
            )
          }

          return (
            <Button
              key={status}
              className={`text-white ${config.color}`}
              onClick={() => handleStatusChange(status)}
              disabled={isPending}
              isLoading={isPending}
              leftIcon={<Icon className="h-4 w-4" />}
            >
              {config.label}
            </Button>
          )
        })}
      </div>

      {/* Cancel Modal */}
      <Modal
        isOpen={cancelModal}
        onClose={() => setCancelModal(false)}
        title="Cancel Order"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-muted-foreground">
            Please provide a reason for cancellation. This will be recorded in the order history.
          </p>
          <Input
            label="Cancellation Reason"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="e.g., Customer requested cancellation"
            required
          />
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setCancelModal(false)}>
              Back
            </Button>
            <Button
              variant="destructive"
              onClick={handleCancel}
              disabled={!cancelReason.trim() || isPending}
            >
              Cancel Order
            </Button>
          </div>
        </div>
      </Modal>

      {/* Return Modal */}
      <Modal
        isOpen={returnModal}
        onClose={() => setReturnModal(false)}
        title="Process Return"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-muted-foreground">
            Please provide a reason for the return. Stock will be restored automatically.
          </p>
          <Input
            label="Return Reason"
            value={returnReason}
            onChange={(e) => setReturnReason(e.target.value)}
            placeholder="e.g., Wrong size, Defective item"
            required
          />
          <Input
            label="Failed delivery reason (optional)"
            value={failedDeliveryReason}
            onChange={(e) => setFailedDeliveryReason(e.target.value)}
            placeholder="e.g., Customer unavailable, refused COD"
          />
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setReturnModal(false)}>
              Back
            </Button>
            <Button
              variant="warning"
              onClick={handleReturn}
              disabled={!returnReason.trim() || isPending}
            >
              Process Return
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}
