/**
 * @fileoverview UI component exports
 * 
 * This file exports all reusable UI components for easy importing.
 * 
 * @example
 * ```tsx
 * import { Button, Input, Card, Badge } from '@/components/admin/ui'
 * ```
 * 
 * @module components/admin/ui
 */

export { Button, buttonVariants, type ButtonProps } from './Button'
export { Input, type InputProps } from './Input'
export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from './Card'
export { Badge, type BadgeProps } from './Badge'
export { Select, type SelectProps, type SelectOption } from './Select'
export { Modal, ConfirmModal, type ModalProps, type ConfirmModalProps } from './Modal'
export { DataTable, type DataTableProps, type Column } from './DataTable'
export { Tabs, TabsList, TabsTrigger, TabsContent, type TabsProps } from './Tabs'
