/**
 * @fileoverview Data table component with sorting, filtering, and pagination
 * 
 * @module components/admin/ui/DataTable
 */

'use client'

import { useState, useMemo, type ReactNode } from 'react'
import { ChevronUp, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from './Button'
import { Input } from './Input'

/**
 * Column definition for the data table
 */
export interface Column<T> {
  /** Unique key for the column */
  key: string
  /** Column header text */
  header: string
  /** Function to render cell content */
  render?: (item: T) => ReactNode
  /** Whether column is sortable */
  sortable?: boolean
  /** Column width class */
  width?: string
  /** Text alignment */
  align?: 'left' | 'center' | 'right'
}

export interface DataTableProps<T> {
  /** Array of data items */
  data: T[]
  /** Column definitions */
  columns: Column<T>[]
  /** Key extractor function */
  getRowKey: (item: T) => string
  /** Items per page */
  pageSize?: number
  /** Whether to show search */
  searchable?: boolean
  /** Search placeholder */
  searchPlaceholder?: string
  /** Search filter function */
  searchFilter?: (item: T, query: string) => boolean
  /** Row click handler */
  onRowClick?: (item: T) => void
  /** Selected row keys for bulk actions */
  selectedKeys?: string[]
  /** Selection change handler */
  onSelectionChange?: (keys: string[]) => void
  /** Whether rows are selectable */
  selectable?: boolean
  /** Empty state message */
  emptyMessage?: string
  /** Additional class names */
  className?: string
  /** Toolbar content (actions, filters) */
  toolbar?: ReactNode
}

type SortDirection = 'asc' | 'desc' | null

/**
 * Reusable data table with sorting, filtering, pagination, and selection
 * 
 * @example
 * ```tsx
 * <DataTable
 *   data={products}
 *   columns={[
 *     { key: 'name', header: 'Name', sortable: true },
 *     { key: 'price', header: 'Price', render: (p) => formatPrice(p.price) },
 *     { key: 'actions', header: '', render: (p) => <ActionMenu product={p} /> },
 *   ]}
 *   getRowKey={(p) => p.id}
 *   searchable
 *   searchFilter={(p, q) => p.name.toLowerCase().includes(q.toLowerCase())}
 * />
 * ```
 */
export function DataTable<T extends Record<string, unknown>>({
  data,
  columns,
  getRowKey,
  pageSize = 10,
  searchable = false,
  searchPlaceholder = 'Search...',
  searchFilter,
  onRowClick,
  selectedKeys = [],
  onSelectionChange,
  selectable = false,
  emptyMessage = 'No data found',
  className,
  toolbar,
}: DataTableProps<T>) {
  const [searchQuery, setSearchQuery] = useState('')
  const [sortKey, setSortKey] = useState<string | null>(null)
  const [sortDirection, setSortDirection] = useState<SortDirection>(null)
  const [currentPage, setCurrentPage] = useState(1)

  // Filter data
  const filteredData = useMemo(() => {
    if (!searchQuery || !searchFilter) return data
    return data.filter((item) => searchFilter(item, searchQuery))
  }, [data, searchQuery, searchFilter])

  // Sort data
  const sortedData = useMemo(() => {
    if (!sortKey || !sortDirection) return filteredData

    return [...filteredData].sort((a, b) => {
      const aVal = a[sortKey]
      const bVal = b[sortKey]

      if (aVal === bVal) return 0
      if (aVal === null || aVal === undefined) return 1
      if (bVal === null || bVal === undefined) return -1

      const comparison = aVal < bVal ? -1 : 1
      return sortDirection === 'asc' ? comparison : -comparison
    })
  }, [filteredData, sortKey, sortDirection])

  // Paginate data
  const totalPages = Math.ceil(sortedData.length / pageSize)
  const paginatedData = sortedData.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  )

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDirection((prev) =>
        prev === 'asc' ? 'desc' : prev === 'desc' ? null : 'asc'
      )
      if (sortDirection === 'desc') setSortKey(null)
    } else {
      setSortKey(key)
      setSortDirection('asc')
    }
  }

  const toggleSelectAll = () => {
    if (!onSelectionChange) return
    const allKeys = paginatedData.map(getRowKey)
    const allSelected = allKeys.every((key) => selectedKeys.includes(key))
    if (allSelected) {
      onSelectionChange(selectedKeys.filter((key) => !allKeys.includes(key)))
    } else {
      onSelectionChange(Array.from(new Set([...selectedKeys, ...allKeys])))
    }
  }

  const toggleSelectRow = (key: string) => {
    if (!onSelectionChange) return
    if (selectedKeys.includes(key)) {
      onSelectionChange(selectedKeys.filter((k) => k !== key))
    } else {
      onSelectionChange([...selectedKeys, key])
    }
  }

  return (
    <div className={cn('w-full', className)}>
      {/* Toolbar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        {searchable && (
          <Input
            placeholder={searchPlaceholder}
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value)
              setCurrentPage(1)
            }}
            className="max-w-xs"
          />
        )}
        {toolbar}
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full">
          <thead className="bg-muted/50">
            <tr>
              {selectable && (
                <th className="w-12 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={
                      paginatedData.length > 0 &&
                      paginatedData.every((item) =>
                        selectedKeys.includes(getRowKey(item))
                      )
                    }
                    onChange={toggleSelectAll}
                    className="rounded border-gray-300"
                  />
                </th>
              )}
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={cn(
                    'px-4 py-3 text-sm font-medium text-muted-foreground',
                    column.width,
                    column.align === 'center' && 'text-center',
                    column.align === 'right' && 'text-end',
                    column.sortable && 'cursor-pointer select-none hover:text-foreground'
                  )}
                  onClick={() => column.sortable && handleSort(column.key)}
                >
                  <div className="flex items-center gap-1">
                    {column.header}
                    {column.sortable && sortKey === column.key && (
                      sortDirection === 'asc' ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : sortDirection === 'desc' ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : null
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paginatedData.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length + (selectable ? 1 : 0)}
                  className="px-4 py-8 text-center text-muted-foreground"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              paginatedData.map((item) => {
                const rowKey = getRowKey(item)
                const isSelected = selectedKeys.includes(rowKey)

                return (
                  <tr
                    key={rowKey}
                    className={cn(
                      'border-t transition-colors',
                      onRowClick && 'cursor-pointer hover:bg-muted/50',
                      isSelected && 'bg-primary/5'
                    )}
                    onClick={() => onRowClick?.(item)}
                  >
                    {selectable && (
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectRow(rowKey)}
                          className="rounded border-gray-300"
                        />
                      </td>
                    )}
                    {columns.map((column) => (
                      <td
                        key={column.key}
                        className={cn(
                          'px-4 py-3 text-sm',
                          column.align === 'center' && 'text-center',
                          column.align === 'right' && 'text-end'
                        )}
                      >
                        {column.render
                          ? column.render(item)
                          : String(item[column.key] ?? '')}
                      </td>
                    ))}
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Showing {(currentPage - 1) * pageSize + 1} to{' '}
            {Math.min(currentPage * pageSize, sortedData.length)} of{' '}
            {sortedData.length} results
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm">
              Page {currentPage} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
