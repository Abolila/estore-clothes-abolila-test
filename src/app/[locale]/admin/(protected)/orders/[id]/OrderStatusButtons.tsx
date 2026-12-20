/**
 * @fileoverview Order status change buttons component
 * 
 * @module app/[locale]/admin/orders/[id]/OrderStatusButtons
 */

'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Modal, Input } from '@/components/admin/ui'
import { orderStatusLabel } from '@/lib/admin-copy'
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
  PENDING: ['CONFIRMED', 'CANCELLED'],
  NEW: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['OUT_FOR_DELIVERY', 'CANCELLED'],
  OUT_FOR_DELIVERY: ['DELIVERED', 'CANCELLED', 'RETURNED'],
  DELIVERED: ['RETURNED'],
}

const STATUS_CONFIG: Record<string, { icon: typeof CheckCircle; color: string }> = {
  CONFIRMED: { icon: CheckCircle, color: 'bg-indigo-600 hover:bg-indigo-700' },
  PREPARING: { icon: Package, color: 'bg-yellow-600 hover:bg-yellow-700' },
  OUT_FOR_DELIVERY: { icon: Truck, color: 'bg-purple-600 hover:bg-purple-700' },
  DELIVERED: { icon: Check, color: 'bg-green-600 hover:bg-green-700' },
  CANCELLED: { icon: XCircle, color: 'bg-red-600 hover:bg-red-700' },
  RETURNED: { icon: RotateCcw, color: 'bg-orange-600 hover:bg-orange-700' },
}

function actionLabel(status: string, locale: string) {
  if (locale === 'ar') {
    return ({ CONFIRMED: 'تأكيد الطلب', PREPARING: 'بدء التجهيز', OUT_FOR_DELIVERY: 'إرسال للتوصيل', DELIVERED: 'تعليم كمُسلَّم', CANCELLED: 'إلغاء الطلب', RETURNED: 'معالجة الإرجاع' } as Record<string, string>)[status] || orderStatusLabel(status, locale)
  }
  if (locale === 'he') {
    return ({ CONFIRMED: 'אישור הזמנה', PREPARING: 'התחלת הכנה', OUT_FOR_DELIVERY: 'שליחה למשלוח', DELIVERED: 'סימון כנמסר', CANCELLED: 'ביטול הזמנה', RETURNED: 'טיפול בהחזרה' } as Record<string, string>)[status] || orderStatusLabel(status, locale)
  }
  return ({ CONFIRMED: 'Confirm Order', PREPARING: 'Start Preparing', OUT_FOR_DELIVERY: 'Send to Delivery', DELIVERED: 'Mark Delivered', CANCELLED: 'Cancel Order', RETURNED: 'Process Return' } as Record<string, string>)[status] || status
}

export function OrderStatusButtons({
  orderId,
  currentStatus,
  locale,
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
        {locale === 'ar' ? 'وصل هذا الطلب إلى حالته النهائية.' : locale === 'he' ? 'ההזמנה הגיעה לסטטוס הסופי.' : 'This order has reached its final status.'}
      </div>
    )
  }

  return (
    <>
      <div className="flex flex-wrap gap-3 rounded-lg border bg-card p-4">
        <span className="flex items-center text-sm text-muted-foreground">
          {locale === 'ar' ? 'تغيير الحالة إلى:' : locale === 'he' ? 'שינוי סטטוס אל:' : 'Change status to:'}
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
                {actionLabel(status, locale)}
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
                {actionLabel(status, locale)}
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
              {actionLabel(status, locale)}
            </Button>
          )
        })}
      </div>

      {/* Cancel Modal */}
      <Modal
        isOpen={cancelModal}
        onClose={() => setCancelModal(false)}
        title={actionLabel('CANCELLED', locale)}
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-muted-foreground">
            {locale === 'ar' ? 'اكتب سبب الإلغاء. سيُحفظ في سجل الطلب.' : locale === 'he' ? 'ציינו סיבת ביטול. היא תישמר בהיסטוריית ההזמנה.' : 'Please provide a reason for cancellation. This will be recorded in the order history.'}
          </p>
          <Input
            label={locale === 'ar' ? 'سبب الإلغاء' : locale === 'he' ? 'סיבת ביטול' : 'Cancellation Reason'}
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder={locale === 'ar' ? 'مثال: طلب العميل الإلغاء' : locale === 'he' ? 'לדוגמה: הלקוח ביקש לבטל' : 'e.g., Customer requested cancellation'}
            required
          />
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setCancelModal(false)}>
              {locale === 'ar' ? 'رجوع' : locale === 'he' ? 'חזרה' : 'Back'}
            </Button>
            <Button
              variant="destructive"
              onClick={handleCancel}
              disabled={!cancelReason.trim() || isPending}
            >
              {actionLabel('CANCELLED', locale)}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Return Modal */}
      <Modal
        isOpen={returnModal}
        onClose={() => setReturnModal(false)}
        title={actionLabel('RETURNED', locale)}
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-muted-foreground">
            {locale === 'ar' ? 'اكتب سبب الإرجاع. سيُعاد المخزون تلقائياً.' : locale === 'he' ? 'ציינו סיבת החזרה. המלאי יוחזר אוטומטית.' : 'Please provide a reason for the return. Stock will be restored automatically.'}
          </p>
          <Input
            label={locale === 'ar' ? 'سبب الإرجاع' : locale === 'he' ? 'סיבת החזרה' : 'Return Reason'}
            value={returnReason}
            onChange={(e) => setReturnReason(e.target.value)}
            placeholder={locale === 'ar' ? 'مثال: مقاس خاطئ أو قطعة تالفة' : locale === 'he' ? 'לדוגמה: מידה שגויה או פריט פגום' : 'e.g., Wrong size, Defective item'}
            required
          />
          <Input
            label={locale === 'ar' ? 'سبب فشل التوصيل (اختياري)' : locale === 'he' ? 'סיבת כישלון מסירה (אופציונלי)' : 'Failed delivery reason (optional)'}
            value={failedDeliveryReason}
            onChange={(e) => setFailedDeliveryReason(e.target.value)}
            placeholder={locale === 'ar' ? 'مثال: العميل غير متاح أو رفض الدفع عند الاستلام' : locale === 'he' ? 'לדוגמה: הלקוח לא זמין או סירב למזומן במסירה' : 'e.g., Customer unavailable, refused COD'}
          />
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setReturnModal(false)}>
              {locale === 'ar' ? 'رجوع' : locale === 'he' ? 'חזרה' : 'Back'}
            </Button>
            <Button
              variant="warning"
              onClick={handleReturn}
              disabled={!returnReason.trim() || isPending}
            >
              {actionLabel('RETURNED', locale)}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}
