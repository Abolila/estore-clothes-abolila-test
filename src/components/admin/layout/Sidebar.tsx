/**
 * @fileoverview Admin sidebar navigation component
 */

'use client'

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
  Building2,
  Undo2,
  Images,
  Bell,
  Store,
  ClipboardList,
  X,
} from 'lucide-react'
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
  collapsed,
  mobileOpen,
  onToggleCollapsed,
  onNavigate,
  onCloseMobile,
}: {
  locale: string
  role: string
  storeSettings?: Record<string, string>
  collapsed: boolean
  mobileOpen: boolean
  onToggleCollapsed: () => void
  onNavigate: () => void
  onCloseMobile: () => void
}) {
  const brandName = storeDisplayName(storeSettings, locale)
  const pathname = usePathname()
  const t = useTranslations('admin')
  const tCommon = useTranslations('common')
  const rtl = locale === 'ar' || locale === 'he'
  const showLabels = !collapsed || mobileOpen

  const allNavItems = [
    { route: 'dashboard' as const, href: `/${locale}/admin`, icon: LayoutDashboard, labelKey: 'dashboard' },
    { route: 'products' as const, href: `/${locale}/admin/products`, icon: Package, labelKey: 'products' },
    { route: 'orders' as const, href: `/${locale}/admin/orders`, icon: ShoppingCart, labelKey: 'orders' },
    { route: 'customers' as const, href: `/${locale}/admin/customers`, icon: Users, labelKey: 'customers' },
    { route: 'reports' as const, href: `/${locale}/admin/reports`, icon: BarChart3, labelKey: 'reports' },
    { route: 'media' as const, href: `/${locale}/admin/media`, icon: Images, labelKey: 'media' },
    { route: 'stockAlerts' as const, href: `/${locale}/admin/stock-alerts`, icon: Bell, labelKey: 'stockAlerts' },
    { route: 'ai' as const, href: `/${locale}/admin/ai`, icon: Sparkles, labelKey: 'ai' },
    { route: 'preparation' as const, href: `/${locale}/admin/preparation`, icon: PackageCheck, labelKey: 'preparation' },
    { route: 'delivery' as const, href: `/${locale}/admin/delivery`, icon: Truck, labelKey: 'delivery' },
    { route: 'settlements' as const, href: `/${locale}/admin/settlements`, icon: Wallet, labelKey: 'settlements' },
    { route: 'deliveryCompanies' as const, href: `/${locale}/admin/settings/delivery-companies`, icon: Building2, labelKey: 'deliveryCompanies' },
    { route: 'inventory' as const, href: `/${locale}/admin/inventory`, icon: Warehouse, labelKey: 'inventory' },
    { route: 'receiving' as const, href: `/${locale}/admin/receiving`, icon: ClipboardList, labelKey: 'receiving' },
    { route: 'marketing' as const, href: `/${locale}/admin/marketing`, icon: Megaphone, labelKey: 'marketing' },
    { route: 'returns' as const, href: `/${locale}/admin/returns`, icon: Undo2, labelKey: 'returns' },
    { route: 'settings' as const, href: `/${locale}/admin/settings`, icon: Settings, labelKey: 'settings' },
    { route: 'translations' as const, href: `/${locale}/admin/settings/translations`, icon: Globe, labelKey: 'translations' },
    { route: 'permissions' as const, href: `/${locale}/admin/settings/permissions`, icon: Shield, labelKey: 'permissions' },
  ] satisfies NavItem[]

  const navItems = allNavItems.filter((item) => canAccessAdminRoute(role, item.route))
  const pinnedRoutes = new Set(['settings', 'translations', 'permissions'])
  const pinnedItems = navItems.filter((item) => pinnedRoutes.has(item.route))

  const isActive = (href: string) => {
    if (href === `/${locale}/admin`) {
      return pathname === href
    }
    return pathname.startsWith(href)
  }

  const CollapseIcon = collapsed
    ? rtl
      ? ChevronLeft
      : ChevronRight
    : rtl
      ? ChevronRight
      : ChevronLeft

  return (
    <aside
      className={cn(
        'fixed inset-y-0 start-0 z-50 flex flex-col border-e bg-card transition-all duration-300 print:hidden',
        showLabels ? 'w-64' : 'w-16',
        mobileOpen ? 'flex' : 'hidden lg:flex'
      )}
    >
      <div className="flex h-16 items-center justify-between gap-2 border-b px-3">
        {showLabels ? (
          <Link href={`/${locale}/admin`} className="flex min-w-0 items-center gap-2" onClick={onNavigate}>
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Tag className="h-5 w-5" />
            </div>
            <span className="truncate text-lg font-bold">{brandName}</span>
          </Link>
        ) : null}
        {showLabels ? (
          <button
            type="button"
            onClick={onToggleCollapsed}
            className="hidden rounded-lg p-2 hover:bg-muted lg:inline-flex"
            aria-label={t('collapseSidebar')}
          >
            <CollapseIcon className="h-5 w-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleCollapsed}
            className="mx-auto hidden rounded-lg p-2 hover:bg-muted lg:inline-flex"
            aria-label={t('expandSidebar')}
          >
            <CollapseIcon className="h-5 w-5" />
          </button>
        )}
        <button
          type="button"
          onClick={onCloseMobile}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg hover:bg-muted lg:hidden"
          aria-label={tCommon('close')}
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3" aria-label={t('dashboard')}>
        <ul className="space-y-1">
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
              <li key={item.href} className={pinnedRoutes.has(item.route) ? 'hidden lg:block' : undefined}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  className={cn(
                    'flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    active
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                    !showLabels && 'justify-center px-2'
                  )}
                  title={!showLabels ? label : undefined}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  {showLabels ? <span className="flex-1 truncate">{label}</span> : null}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      {showLabels && pinnedItems.length > 0 ? (
        <div className="shrink-0 border-t p-2 lg:hidden">
          <ul className="space-y-1">
            {pinnedItems.map((item) => {
              const Icon = item.icon
              const active = isActive(item.href)
              let label: string
              try {
                label = t(item.labelKey)
              } catch {
                label = item.labelKey
              }
              return (
                <li key={`pinned-${item.href}`}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    className={cn(
                      'flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                      active
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    )}
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                    <span className="flex-1 truncate">{label}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      ) : null}

      <div className="shrink-0 border-t p-3">
        <Link
          href={`/${locale}`}
          onClick={onNavigate}
          className={cn(
            'flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground',
            !showLabels && 'justify-center px-2'
          )}
          title={!showLabels ? t('backToStore') : undefined}
        >
          <Store className="h-5 w-5 shrink-0" />
          {showLabels ? <span>{t('backToStore')}</span> : null}
        </Link>
        {showLabels ? (
          <p className="mt-2 px-3 text-xs text-muted-foreground">
            © {new Date().getFullYear()} {brandName}
          </p>
        ) : null}
      </div>
    </aside>
  )
}
