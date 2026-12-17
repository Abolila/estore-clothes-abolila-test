/**
 * @fileoverview CSV import/export utilities
 * 
 * Features:
 * - Parse CSV uploads
 * - Generate CSV exports
 * - Column mapping
 * - Validation with error reporting
 * 
 * @module lib/csv
 */

import { z } from 'zod'

/**
 * CSV parsing result
 */
export interface ParseResult<T> {
  success: boolean
  data: T[]
  errors: Array<{
    row: number
    column: string
    message: string
  }>
  totalRows: number
  validRows: number
}

/**
 * Column mapping configuration
 */
export interface ColumnMapping {
  csvColumn: string
  dbField: string
  required: boolean
  transform?: (value: string) => unknown
}

/**
 * Parse CSV string to array of objects
 * 
 * @param csvString - Raw CSV content
 * @param hasHeader - Whether first row is header
 * @returns Parsed rows as objects
 */
export function parseCSV(csvString: string, hasHeader = true): Record<string, string>[] {
  const lines = csvString.trim().split('\n')
  if (lines.length === 0) return []

  // Parse header
  const headers = hasHeader
    ? parseCSVLine(lines[0])
    : lines[0].split(',').map((_, i) => `column_${i}`)

  // Parse data rows
  const dataLines = hasHeader ? lines.slice(1) : lines
  
  return dataLines.map((line) => {
    const values = parseCSVLine(line)
    const row: Record<string, string> = {}
    
    headers.forEach((header, index) => {
      row[header.trim()] = values[index]?.trim() || ''
    })
    
    return row
  })
}

/**
 * Parse a single CSV line handling quotes
 */
function parseCSVLine(line: string): string[] {
  const result: string[] = []
  let current = ''
  let inQuotes = false

  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current)
      current = ''
    } else {
      current += char
    }
  }
  
  result.push(current)
  return result
}

/**
 * Validate and transform CSV data with schema
 * 
 * @param rows - Parsed CSV rows
 * @param schema - Zod schema for validation
 * @param mapping - Column mapping configuration
 * @returns Validation result with errors
 */
export function validateCSVData<T>(
  rows: Record<string, string>[],
  schema: z.ZodSchema<T>,
  mapping: ColumnMapping[]
): ParseResult<T> {
  const data: T[] = []
  const errors: ParseResult<T>['errors'] = []

  rows.forEach((row, index) => {
    const rowNum = index + 2 // +1 for header, +1 for 1-based index

    try {
      // Transform row based on mapping
      const transformed: Record<string, unknown> = {}
      
      for (const map of mapping) {
        const rawValue = row[map.csvColumn]
        
        if (map.required && (!rawValue || rawValue.trim() === '')) {
          errors.push({
            row: rowNum,
            column: map.csvColumn,
            message: `Required field "${map.csvColumn}" is empty`,
          })
          continue
        }

        if (rawValue !== undefined && rawValue !== '') {
          transformed[map.dbField] = map.transform
            ? map.transform(rawValue)
            : rawValue
        }
      }

      // Validate with schema
      const result = schema.safeParse(transformed)
      
      if (result.success) {
        data.push(result.data)
      } else {
        result.error.issues.forEach((err) => {
          errors.push({
            row: rowNum,
            column: err.path.join('.'),
            message: err.message,
          })
        })
      }
    } catch (err) {
      errors.push({
        row: rowNum,
        column: 'unknown',
        message: err instanceof Error ? err.message : 'Unknown error',
      })
    }
  })

  return {
    success: errors.length === 0,
    data,
    errors,
    totalRows: rows.length,
    validRows: data.length,
  }
}

/**
 * Generate CSV string from data
 * 
 * @param data - Array of objects to export
 * @param columns - Column definitions
 * @returns CSV string
 */
export function generateCSV<T extends Record<string, unknown>>(
  data: T[],
  columns: Array<{ key: keyof T; header: string; format?: (value: unknown) => string }>
): string {
  if (data.length === 0) return ''

  // Header row
  const header = columns.map((col) => escapeCSVValue(col.header)).join(',')

  // Data rows
  const rows = data.map((item) => {
    return columns
      .map((col) => {
        const value = item[col.key]
        const formatted = col.format ? col.format(value) : String(value ?? '')
        return escapeCSVValue(formatted)
      })
      .join(',')
  })

  return [header, ...rows].join('\n')
}

/**
 * Escape a value for CSV
 */
function escapeCSVValue(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`
  }
  return value
}

/**
 * Product CSV column mapping
 */
export const PRODUCT_CSV_MAPPING: ColumnMapping[] = [
  { csvColumn: 'sku', dbField: 'sku', required: true },
  { csvColumn: 'name_en', dbField: 'nameEn', required: true },
  { csvColumn: 'name_ar', dbField: 'nameAr', required: false },
  { csvColumn: 'name_he', dbField: 'nameHe', required: false },
  { csvColumn: 'price', dbField: 'price', required: true, transform: (v) => parseFloat(v) || 0 },
  { csvColumn: 'compare_price', dbField: 'compareAtPrice', required: false, transform: (v) => parseFloat(v) || null },
  { csvColumn: 'cost_price', dbField: 'costPrice', required: false, transform: (v) => parseFloat(v) || null },
  { csvColumn: 'category', dbField: 'category', required: false },
  { csvColumn: 'status', dbField: 'status', required: false },
  { csvColumn: 'tags', dbField: 'tags', required: false },
  { csvColumn: 'description_en', dbField: 'descriptionEn', required: false },
  { csvColumn: 'description_ar', dbField: 'descriptionAr', required: false },
]

/**
 * Product export columns
 */
export const PRODUCT_EXPORT_COLUMNS = [
  { key: 'sku' as const, header: 'SKU' },
  { key: 'nameEn' as const, header: 'Name (EN)' },
  { key: 'nameAr' as const, header: 'Name (AR)' },
  { key: 'price' as const, header: 'Price' },
  { key: 'compareAtPrice' as const, header: 'Compare Price' },
  { key: 'status' as const, header: 'Status' },
  { key: 'category' as const, header: 'Category', format: (v: unknown) => (v as { nameEn?: string })?.nameEn || '' },
  { key: 'tags' as const, header: 'Tags' },
]

/**
 * Order export columns
 */
export const ORDER_EXPORT_COLUMNS = [
  { key: 'orderNumber' as const, header: 'Order Number' },
  { key: 'createdAt' as const, header: 'Date', format: (v: unknown) => new Date(v as string).toISOString() },
  { key: 'status' as const, header: 'Status' },
  { key: 'customerName' as const, header: 'Customer' },
  { key: 'customerPhone' as const, header: 'Phone' },
  { key: 'shippingCity' as const, header: 'City' },
  { key: 'total' as const, header: 'Total' },
  { key: 'paymentMethod' as const, header: 'Payment Method' },
  { key: 'paymentStatus' as const, header: 'Payment Status' },
]

/**
 * Generate CSV template for product import
 */
export function generateProductTemplate(): string {
  const headers = PRODUCT_CSV_MAPPING.map((m) => m.csvColumn)
  const exampleRow = [
    'SKU-001',
    'Product Name',
    'اسم المنتج',
    'שם המוצר',
    '99.99',
    '129.99',
    '50.00',
    'clothing',
    'ACTIVE',
    'tag1,tag2',
    'Product description',
    'وصف المنتج',
  ]
  
  return [headers.join(','), exampleRow.join(',')].join('\n')
}
