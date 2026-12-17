# Admin Components

This directory contains all reusable UI components for the admin panel.

## Directory Structure

```
admin/
├── layout/           # Layout components (Sidebar, Header, etc.)
├── ui/               # Base UI components (Button, Input, etc.)
├── products/         # Product-specific components
├── orders/           # Order-specific components
├── reports/          # Charts and report components
├── ai/               # AI-powered feature components
└── shared/           # Shared utility components
```

## Component Guidelines

1. **Props Documentation**: All components use TypeScript interfaces with JSDoc comments
2. **Translations**: Use `useTranslations` hook from next-intl
3. **RTL Support**: Components support RTL layouts automatically
4. **Accessibility**: ARIA labels and keyboard navigation included

## Usage Example

```tsx
import { Button } from '@/components/admin/ui/Button'
import { DataTable } from '@/components/admin/ui/DataTable'

export function ProductList() {
  return (
    <DataTable columns={columns} data={products}>
      <Button onClick={handleAdd}>Add Product</Button>
    </DataTable>
  )
}
```
