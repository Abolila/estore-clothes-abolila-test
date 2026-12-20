/**
 * @fileoverview Admin sidebar navigation component
 */

'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Warehouse,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  Users,
  Tag,
  Megaphone,
  Sparkles,
  Globe,
  Shield,
  PackageCheck,
  Truck,
  Wallet,
  Building2, Undo2, Images, Bell } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  canAccessAdminRoute,
  type AdminRouteKey,
} from '@/lib/permissions'
import { storeDisplayName } from '@/lib/delivery'

interface NavItem {
  route: AdminRouteKey
  href: string
  icon: React.ElementType
  labelKey: string
}

export function Sidebar({
  locale,
  role,
  storeSettings = {},
}: {
  locale: string
  role: string
  storeSettings?: Record<string, string>
}) {
  const brandName = storeDisplayName(storeSettings, locale)
  const [collapsed, setCollapsed] = useState(false)
  const pathname = usePathname()
  const t = useTranslations('admin')

  const allNavItems = [
    { route: 'dashboard' as const, href: `/${locale}/admin`, icon: LayoutDashboard, labelKey: 'dashboard' },
    { route: 'products' as const, href: `/${locale}/admin/products`, icon: Package, labelKey: 'products' },
    { route: 'orders' as const, href: `/${locale}/admin/orders`, icon: ShoppingCart, labelKey: 'orders' },
    { route: 'preparation' as const, href: `/${locale}/admin/preparation`, icon: PackageCheck, labelKey: 'preparation' },
    { route: 'delivery' as const, href: `/${locale}/admin/delivery`, icon: Truck, labelKey: 'delivery' },
    { route: 'settlements' as const, href: `/${locale}/admin/settlements`, icon: Wallet, labelKey: 'settlements' },
    { route: 'deliveryCompanies' as const, href: `/${locale}/admin/settings/delivery-companies`, icon: Building2, labelKey: 'deliveryCompanies' },
    { route: 'inventory' as const, href: `/${locale}/admin/inventory`, icon: Warehouse, labelKey: 'inventory' },
    { route: 'customers' as const, href: `/${locale}/admin/customers`, icon: Users, labelKey: 'customers' },
    { route: 'marketing' as const, href: `/${locale}/admin/marketing`, icon: Megaphone, labelKey: 'marketing' },
    { route: 'returns' as const, href: `/${locale}/admin/returns`, icon: Undo2, labelKey: 'returns' },
    { route: 'stockAlerts' as const, href: `/${locale}/admin/stock-alerts`, icon: Bell, labelKey: 'stockAlerts' },
    { route: 'media' as const, href: `/${locale}/admin/media`, icon: Images, labelKey: 'media' },
    { route: 'reports' as const, href: `/${locale}/admin/reports`, icon: BarChart3, labelKey: 'reports' },
    { route: 'ai' as const, href: `/${locale}/admin/ai`, icon: Sparkles, labelKey: 'ai' },
    { route: 'settings' as const, href: `/${locale}/admin/settings`, icon: Settings, labelKey: 'settings' },
    { route: 'translations' as const, href: `/${locale}/admin/settings/translations`, icon: Globe, labelKey: 'translations' },
    { route: 'permissions' as const, href: `/${locale}/admin/settings/permissions`, icon: Shield, labelKey: 'permissions' },
  ] satisfies NavItem[]

  const navItems = allNavItems.filter((item) => canAccessAdminRoute(role, item.route))

  const isActive = (href: string) => {
    if (href === `/${locale}/admin`) {
      return pathname === href
    }
    return pathname.startsWith(href)
  }

  return (
    <aside
      className={cn(
        'fixed inset-y-0 start-0 z-40 flex flex-col border-e bg-card transition-all duration-300',
        collapsed ? 'w-16' : 'w-64'
      )}
    >
      <div className="flex h-16 items-center justify-between border-b px-4">
        {!collapsed && (
          <Link href={`/${locale}/admin`} className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Tag className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold">{brandName}</span>
          </Link>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="rounded-lg p-2 hover:bg-muted"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? (
            <ChevronRight className="h-5 w-5" />
          ) : (
            <ChevronLeft className="h-5 w-5" />
          )}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-4">
        <ul className="space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon
            const active = isActive(item.href)

            let label: string
            try {
              label = t(item.labelKey)
            } catch {
              label = item.labelKey
            }

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    active
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                    collapsed && 'justify-center px-2'
                  )}
                  title={collapsed ? label : undefined}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  {!collapsed && <span className="flex-1">{label}</span>}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      <div className="border-t p-4">
        {!collapsed && (
          <p className="text-xs text-muted-foreground">© {new Date().getFullYear()} {brandName}</p>
        )}
      </div>
    </aside>
  )
}