/**
 * @fileoverview Admin sidebar navigation component
 * 
 * Features:
 * - Collapsible navigation
 * - Active state highlighting
 * - i18n support
 * - RTL compatible
 * 
 * @module components/admin/layout/Sidebar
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
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface NavItem {
  href: string
  icon: React.ElementType
  labelKey: string
  badge?: number
}

/**
 * Sidebar navigation component for admin panel
 * 
 * @param props.locale - Current locale for link generation
 */
export function Sidebar({ locale }: { locale: string }) {
  const [collapsed, setCollapsed] = useState(false)
  const pathname = usePathname()
  const t = useTranslations('nav')

  const navItems: NavItem[] = [
    { href: `/${locale}/admin`, icon: LayoutDashboard, labelKey: 'dashboard' },
    { href: `/${locale}/admin/products`, icon: Package, labelKey: 'products' },
    { href: `/${locale}/admin/orders`, icon: ShoppingCart, labelKey: 'orders' },
    { href: `/${locale}/admin/inventory`, icon: Warehouse, labelKey: 'inventory' },
    { href: `/${locale}/admin/customers`, icon: Users, labelKey: 'customers' },
    { href: `/${locale}/admin/marketing`, icon: Megaphone, labelKey: 'marketing' },
    { href: `/${locale}/admin/reports`, icon: BarChart3, labelKey: 'reports' },
    { href: `/${locale}/admin/ai`, icon: Sparkles, labelKey: 'ai' },
    { href: `/${locale}/admin/settings`, icon: Settings, labelKey: 'settings' },
    { href: `/${locale}/admin/settings/translations`, icon: Globe, labelKey: 'translations' },
  ]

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
      {/* Logo */}
      <div className="flex h-16 items-center justify-between border-b px-4">
        {!collapsed && (
          <Link href={`/${locale}/admin`} className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Tag className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold">ABOLILA</span>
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

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto p-4">
        <ul className="space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon
            const active = isActive(item.href)
            
            // Handle potentially missing translation keys gracefully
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
                  {!collapsed && (
                    <>
                      <span className="flex-1">{label}</span>
                      {item.badge !== undefined && item.badge > 0 && (
                        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 text-xs text-destructive-foreground">
                          {item.badge}
                        </span>
                      )}
                    </>
                  )}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* Footer */}
      <div className="border-t p-4">
        {!collapsed && (
          <p className="text-xs text-muted-foreground">
            © 2024 ABOLILA Store
          </p>
        )}
      </div>
    </aside>
  )
}
