/**
 * @fileoverview Delivery slip component for printing
 * 
 * @module app/[locale]/admin/orders/[id]/print/DeliverySlip
 */

'use client'

import { useRef } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { formatPrice } from '@/lib/utils'
import { storeDisplayName } from '@/lib/delivery'
import { Button } from '@/components/admin/ui'
import { Printer, ArrowLeft } from 'lucide-react'
import Link from 'next/link'

interface Order {
  id: string
  orderNumber: string
  customerName: string
  customerPhone: string
  shippingAddress: string
  shippingCity: string
  deliveryCompany: string | null
  total: number
  paymentMethod: string
  createdAt: Date
  items: Array<{
    nameEn: string
    nameAr: string
    size: string | null
    color: string | null
    quantity: number
  }>
}

interface DeliverySlipProps {
  order: Order
  storeSettings: Record<string, string>
  format: 'a5' | 'thermal'
  locale: string
}

export function DeliverySlip({
  order,
  storeSettings,
  format,
  locale,
}: DeliverySlipProps) {
  const printRef = useRef<HTMLDivElement>(null)

  const handlePrint = () => {
    window.print()
  }

  const storeName = storeDisplayName(storeSettings, locale)
  const storePhone = storeSettings.store_phone || ''
  const storeAddress = storeSettings.store_address || ''

  if (format === 'thermal') {
    return (
      <>
        {/* Print Controls - Hidden when printing */}
        <div className="no-print fixed inset-x-0 top-0 z-50 flex items-center justify-between bg-background p-4 shadow">
          <Link href={`/${locale}/admin/orders/${order.id}`}>
            <Button variant="ghost" leftIcon={<ArrowLeft className="h-4 w-4" />}>
              Back to Order
            </Button>
          </Link>
          <div className="flex gap-2">
            <Link href={`/${locale}/admin/orders/${order.id}/print?format=a5`}>
              <Button variant="outline">A5 Format</Button>
            </Link>
            <Button onClick={handlePrint} leftIcon={<Printer className="h-4 w-4" />}>
              Print
            </Button>
          </div>
        </div>

        {/* Thermal Slip - 80mm width */}
        <div className="flex justify-center pt-20 no-print:pt-0">
          <div
            ref={printRef}
            className="print-thermal w-[80mm] bg-white p-3 text-xs"
          >
            {/* Header */}
            <div className="text-center border-b border-dashed pb-2">
              <h1 className="text-lg font-bold">{storeName}</h1>
              {storePhone && <p>{storePhone}</p>}
            </div>

            {/* Order Info */}
            <div className="border-b border-dashed py-2">
              <div className="flex justify-between">
                <span>Order #:</span>
                <span className="font-bold">{order.orderNumber}</span>
              </div>
              <div className="flex justify-between">
                <span>Date:</span>
                <span>{new Date(order.createdAt).toLocaleDateString()}</span>
              </div>
            </div>

            {/* Customer */}
            <div className="border-b border-dashed py-2">
              <p className="font-bold">{order.customerName}</p>
              <p>{order.customerPhone}</p>
              <p className="text-[10px]">{order.shippingAddress}</p>
              <p>{order.shippingCity}</p>
            </div>

            {/* Items */}
            <div className="border-b border-dashed py-2">
              {order.items.map((item, index) => (
                <div key={index} className="flex justify-between py-1">
                  <div>
                    <p className="font-medium">{item.nameEn}</p>
                    <p className="text-[10px] text-gray-600">
                      {item.size && `Size: ${item.size}`}
                      {item.size && item.color && ' | '}
                      {item.color && `Color: ${item.color}`}
                    </p>
                  </div>
                  <span>×{item.quantity}</span>
                </div>
              ))}
            </div>

            {/* Total */}
            <div className="py-2 text-center">
              <p className="text-lg font-bold">
                {order.paymentMethod === 'COD' ? 'COD: ' : 'Total: '}
                {formatPrice(order.total, locale)}
              </p>
              {order.deliveryCompany && (
                <p className="text-[10px]">Via: {order.deliveryCompany}</p>
              )}
            </div>

            {/* QR Code */}
            <div className="flex justify-center py-2">
              <QRCodeSVG value={order.orderNumber} size={60} />
            </div>

            <p className="text-center text-[10px]">Thank you for your order!</p>
          </div>
        </div>
      </>
    )
  }

  // A5 Format
  return (
    <>
      {/* Print Controls */}
      <div className="no-print fixed inset-x-0 top-0 z-50 flex items-center justify-between bg-background p-4 shadow">
        <Link href={`/${locale}/admin/orders/${order.id}`}>
          <Button variant="ghost" leftIcon={<ArrowLeft className="h-4 w-4" />}>
            Back to Order
          </Button>
        </Link>
        <div className="flex gap-2">
          <Link href={`/${locale}/admin/orders/${order.id}/print?format=thermal`}>
            <Button variant="outline">Thermal Format</Button>
          </Link>
          <Button onClick={handlePrint} leftIcon={<Printer className="h-4 w-4" />}>
            Print
          </Button>
        </div>
      </div>

      {/* A5 Slip */}
      <div className="flex justify-center pt-20 no-print:pt-0">
        <div
          ref={printRef}
            className="print-a5 w-[148mm] max-w-full min-h-[210mm] bg-white p-6 shadow-lg"
        >
          {/* Header */}
          <div className="flex items-start justify-between border-b pb-4">
            <div>
              <h1 className="text-2xl font-bold">{storeName}</h1>
              {storePhone && <p className="text-sm text-gray-600">{storePhone}</p>}
              {storeAddress && <p className="text-sm text-gray-600">{storeAddress}</p>}
            </div>
            <div className="text-end">
              <QRCodeSVG value={order.orderNumber} size={80} />
              <p className="mt-1 text-sm font-mono">{order.orderNumber}</p>
            </div>
          </div>

          {/* Customer Info */}
          <div className="mt-4 rounded-lg bg-gray-50 p-4">
            <h2 className="mb-2 text-sm font-semibold text-gray-500">DELIVER TO:</h2>
            <p className="text-lg font-bold">{order.customerName}</p>
            <p className="text-lg">{order.customerPhone}</p>
            <p className="mt-2">{order.shippingAddress}</p>
            <p className="font-medium">{order.shippingCity}</p>
          </div>

          {/* Order Details */}
          <div className="mt-4">
            <h2 className="mb-2 text-sm font-semibold text-gray-500">ORDER ITEMS:</h2>
            <table className="w-full">
              <thead>
                <tr className="border-b text-left text-sm text-gray-500">
                  <th className="pb-2">Item</th>
                  <th className="pb-2">Size</th>
                  <th className="pb-2">Color</th>
                  <th className="pb-2 text-end">Qty</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item, index) => (
                  <tr key={index} className="border-b">
                    <td className="py-2">
                      <p className="font-medium">{item.nameEn}</p>
                      <p className="text-sm text-gray-600">{item.nameAr}</p>
                    </td>
                    <td className="py-2">{item.size || '-'}</td>
                    <td className="py-2">{item.color || '-'}</td>
                    <td className="py-2 text-end font-medium">{item.quantity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Footer */}
          <div className="mt-6 flex items-end justify-between border-t pt-4">
            <div>
              {order.deliveryCompany && (
                <p className="text-sm">
                  <span className="text-gray-500">Delivery Company: </span>
                  <span className="font-medium">{order.deliveryCompany}</span>
                </p>
              )}
              <p className="text-sm">
                <span className="text-gray-500">Date: </span>
                <span>{new Date(order.createdAt).toLocaleDateString()}</span>
              </p>
            </div>
            <div className="text-end">
              <p className="text-sm text-gray-500">
                {order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Paid'}
              </p>
              <p className="text-2xl font-bold">
                {formatPrice(order.total, locale)}
              </p>
            </div>
          </div>

          {/* Signature Line */}
          <div className="mt-8 border-t pt-4">
            <div className="flex justify-between">
              <div className="w-1/3 border-b border-dashed">
                <p className="text-xs text-gray-500">Customer Signature</p>
              </div>
              <div className="w-1/3 border-b border-dashed">
                <p className="text-xs text-gray-500">Driver Signature</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
