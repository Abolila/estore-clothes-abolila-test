/**
 * @fileoverview Zod validation schemas for all inputs
 * 
 * Security:
 * - All API inputs validated before processing
 * - Type-safe validation with detailed error messages
 * - Prevents SQL injection and malformed data
 * 
 * @module lib/validations
 */

import { z } from 'zod'

/**
 * Login validation schema
 */
export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

/**
 * Product validation schema
 */
export const productSchema = z.object({
  nameAr: z.string().min(1, 'Arabic name is required').max(200),
  nameEn: z.string().min(1, 'English name is required').max(200),
  nameHe: z.string().max(200).optional(),
  descriptionAr: z.string().max(5000).optional(),
  descriptionEn: z.string().max(5000).optional(),
  descriptionHe: z.string().max(5000).optional(),
  price: z.number().min(0, 'Price must be positive'),
  compareAtPrice: z.number().min(0).optional().nullable(),
  costPrice: z.number().min(0).optional().nullable(),
  categoryId: z.string().cuid().optional().nullable(),
  status: z.enum(['ACTIVE', 'DRAFT', 'ARCHIVED']).optional(),
  isFeatured: z.boolean().optional(),
  tags: z.string().max(500).optional(),
  slug: z.string().regex(/^[a-z0-9-]+$/, 'Slug must be lowercase with hyphens').optional(),
  metaTitleAr: z.string().max(60).optional(),
  metaTitleEn: z.string().max(60).optional(),
  metaTitleHe: z.string().max(60).optional(),
  metaDescriptionAr: z.string().max(160).optional(),
  metaDescriptionEn: z.string().max(160).optional(),
  metaDescriptionHe: z.string().max(160).optional(),
})

export const productUpdateSchema = productSchema.partial()

/**
 * Product variant schema
 */
export const variantSchema = z.object({
  size: z.string().max(50).optional().nullable(),
  color: z.string().max(50).optional().nullable(),
  colorCode: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid color code').optional().nullable(),
  price: z.number().min(0).optional().nullable(),
  stock: z.number().int().min(0),
  lowStockThreshold: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
})

/**
 * Order validation schema
 */
export const orderSchema = z.object({
  customerName: z.string().min(1, 'Name is required').max(200),
  customerEmail: z.string().email().optional().nullable(),
  customerPhone: z.string().min(8, 'Valid phone required').max(20),
  customerPhoneSecondary: z.string().max(20).optional().nullable(),
  shippingAddress: z.string().min(5, 'Address is required').max(500),
  shippingCity: z.string().min(1, 'City is required').max(100),
  shippingArea: z.string().max(200).optional().nullable(),
  shippingZone: z.string().max(100).optional().nullable(),
  deliveryInstructions: z.string().max(1000).optional().nullable(),
  deliveryCompany: z.string().max(100).optional().nullable(),
  deliveryCompanyId: z.string().cuid().optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
  paymentMethod: z.enum(['COD']).optional(),
  shippingCost: z.number().min(0).optional(),
  tax: z.number().min(0).optional(),
  discount: z.number().min(0).optional(),
  expectedDeliveryDate: z.string().datetime().optional().nullable(),
  items: z.array(z.object({
    productId: z.string().cuid(),
    variantId: z.string().cuid().optional().nullable(),
    quantity: z.number().int().min(1),
    price: z.number().min(0),
    nameAr: z.string(),
    nameEn: z.string(),
    nameHe: z.string().optional(),
    size: z.string().optional().nullable(),
    color: z.string().optional().nullable(),
  })).min(1, 'At least one item is required'),
})

/**
 * Order status update schema
 */
export const orderStatusSchema = z.object({
  status: z.enum([
    'NEW',
    'PENDING',
    'CONFIRMED',
    'PREPARING',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
    'CANCELLED',
    'RETURNED',
  ]),
  note: z.string().max(500).optional(),
  failedDeliveryReason: z.string().max(500).optional().nullable(),
  returnReason: z.string().max(500).optional().nullable(),
})

export const deliveryCompanySchema = z.object({
  nameAr: z.string().min(1).max(120),
  nameEn: z.string().min(1).max(120),
  nameHe: z.string().max(120).optional(),
  fee: z.number().min(0),
  isActive: z.boolean().optional(),
  notes: z.string().max(500).optional().nullable(),
  sortOrder: z.number().int().min(0).optional(),
})

export const deliveryCompanyUpdateSchema = deliveryCompanySchema.partial()

export const cashCollectionSchema = z.object({
  amount: z.number().positive(),
  collectedAt: z.string().datetime().optional(),
  note: z.string().max(500).optional().nullable(),
})

export const assignCourierSchema = z.object({
  deliveryCompanyId: z.string().cuid(),
  trackingNumber: z.string().max(100).optional().nullable(),
})

export const courierSettlementSchema = z.object({
  deliveryCompanyId: z.string().cuid(),
  periodStart: z.string().datetime().optional().nullable(),
  periodEnd: z.string().datetime().optional().nullable(),
  receivedAmount: z.number().min(0).optional(),
  note: z.string().max(1000).optional().nullable(),
  orderIds: z.array(z.string().cuid()).optional(),
})

/**
 * Category validation schema
 */
export const categorySchema = z.object({
  nameAr: z.string().min(1).max(100),
  nameEn: z.string().min(1).max(100),
  nameHe: z.string().max(100).optional(),
  descriptionAr: z.string().max(500).optional(),
  descriptionEn: z.string().max(500).optional(),
  descriptionHe: z.string().max(500).optional(),
  parentId: z.string().cuid().optional().nullable(),
  slug: z.string().regex(/^[a-z0-9-]+$/).optional(),
  image: z.string().url().optional(),
  sortOrder: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
})

/**
 * Delivery zone schema
 */
export const deliveryZoneSchema = z.object({
  nameAr: z.string().min(1).max(100),
  nameEn: z.string().min(1).max(100),
  nameHe: z.string().max(100).optional(),
  rate: z.number().min(0),
  estimatedDays: z.number().int().min(1).max(30),
  isActive: z.boolean().optional(),
})

/**
 * User/Staff validation schema
 */
export const userSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain uppercase letter')
    .regex(/[a-z]/, 'Password must contain lowercase letter')
    .regex(/[0-9]/, 'Password must contain a number'),
  name: z.string().min(1).max(100),
  phone: z.string().max(20).optional(),
  role: z.enum([
    'SUPER_ADMIN',
    'ADMIN',
    'MANAGER',
    'STAFF',
    'WAREHOUSE',
    'SUPPORT',
    'DEVELOPER',
    'CUSTOMER',
  ]),
})

/**
 * Stock adjustment schema
 */
export const stockAdjustmentSchema = z.object({
  variantId: z.string().cuid(),
  quantity: z.number().int(),
  reason: z.enum(['ADJUSTMENT', 'RESTOCK', 'DAMAGE', 'RETURN']),
  note: z.string().max(500).optional(),
})

/**
 * Promo code schema
 */
export const promoCodeSchema = z.object({
  code: z.string().min(3).max(20).regex(/^[A-Z0-9]+$/),
  discountType: z.enum(['PERCENTAGE', 'FIXED']),
  discountValue: z.number().min(0),
  minOrderAmount: z.number().min(0).optional(),
  maxUses: z.number().int().min(1).optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  isActive: z.boolean().optional(),
})

/**
 * CSV import validation
 */
export const csvProductRowSchema = z.object({
  sku: z.string().min(1),
  nameEn: z.string().min(1),
  nameAr: z.string().optional(),
  nameHe: z.string().optional(),
  price: z.coerce.number().min(0),
  compareAtPrice: z.coerce.number().min(0).optional(),
  costPrice: z.coerce.number().min(0).optional(),
  category: z.string().optional(),
  status: z.enum(['ACTIVE', 'DRAFT', 'ARCHIVED']).optional(),
  tags: z.string().optional(),
  descriptionEn: z.string().optional(),
  descriptionAr: z.string().optional(),
})

/**
 * File upload validation
 */
export const fileUploadSchema = z.object({
  filename: z.string().max(255),
  mimeType: z.enum([
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'text/csv',
    'application/pdf',
  ]),
  size: z.number().max(5 * 1024 * 1024, 'File size must be under 5MB'),
})

/**
 * Search/filter validation
 */
export const searchSchema = z.object({
  query: z.string().max(200).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  sortBy: z.string().max(50).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
})

/**
 * Validate and return parsed data or throw
 */
export function validate<T>(schema: z.ZodSchema<T>, data: unknown): T {
  return schema.parse(data)
}

/**
 * Safe validate that returns result object
 */
export function safeValidate<T>(schema: z.ZodSchema<T>, data: unknown): {
  success: boolean
  data?: T
  errors?: z.ZodError['issues']
} {
  const result = schema.safeParse(data)
  if (result.success) {
    return { success: true, data: result.data }
  }
  return { success: false, errors: result.error.issues }
}
