/**
 * @fileoverview Admin header component with search and user menu
 *
 * Features:
 * - Global search bar
 * - Language switcher
 * - User menu with logout
 * - Notifications (future)
 *
 * @module components/admin/layout/Header
 */

'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'
import {
  Search,
  Bell,
  User,
  LogOut,
  Globe,
  Menu,
  Package,
  ShoppingCart,
  Users as UsersIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'

interface HeaderProps {
  locale: string
  user: {
    name: string
    email: string
    role: string
  } | null
  brandName: string
  sidebarCollapsed?: boolean
  onMenuClick?: () => void
}

interface SearchResult {
  type: 'product' | 'order' | 'customer'
  id: string
  title: string
  subtitle?: string
  href: string
}

const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'ar', name: 'العربية' },
  { code: 'he', name: 'עברית' },
]

/**
 * Admin header with global search and user controls
 */
export function Header({ locale, user, brandName, sidebarCollapsed, onMenuClick }: HeaderProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<SearchResult[]>([])
  const [showSearch, setShowSearch] = useState(false)
  const [showUserMenu, setShowUserMenu] = useState(false)
  const [showLangMenu, setShowLangMenu] = useState(false)
  const [showNotifications, setShowNotifications] = useState(false)
  const [notifications, setNotifications] = useState<Array<{ id: string; kind: string; title: string; href: string }>>([])

  const searchRef = useRef<HTMLDivElement>(null)
  const userMenuRef = useRef<HTMLDivElement>(null)
  const langMenuRef = useRef<HTMLDivElement>(null)
  const notifyRef = useRef<HTMLDivElement>(null)

  const router = useRouter()
  const pathname = usePathname()
  const t = useTranslations('common')
  const tAuth = useTranslations('auth')

  // Close menus on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSearch(false)
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setShowUserMenu(false)
      }
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setShowLangMenu(false)
      }
      if (notifyRef.current && !notifyRef.current.contains(e.target as Node)) {
        setShowNotifications(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    if (searchQuery.length < 2) {
      setSearchResults([])
      return
    }

    const handle = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/admin/search?q=${encodeURIComponent(searchQuery)}&locale=${encodeURIComponent(locale)}`,
        )
        if (!res.ok) {
          setSearchResults([])
          return
        }
        const data = await res.json()
        setSearchResults(Array.isArray(data.results) ? data.results : [])
      } catch {
        setSearchResults([])
      }
    }, 250)

    return () => window.clearTimeout(handle)
  }, [searchQuery, locale])

  useEffect(() => {
    let cancelled = false
    fetch('/api/admin/notifications')
      .then((res) => (res.ok ? res.json() : { items: [] }))
      .then((data) => {
        if (!cancelled) setNotifications(Array.isArray(data.items) ? data.items : [])
      })
      .catch(() => {
        if (!cancelled) setNotifications([])
      })
    return () => {
      cancelled = true
    }
  }, [pathname])

  const handleLanguageChange = (langCode: string) => {
    const newPath = pathname.replace(`/${locale}`, `/${langCode}`)
    router.push(newPath)
    setShowLangMenu(false)
  }

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
      router.push(`/${locale}/admin/login`)
    } catch (error) {
      console.error('Logout failed:', error)
    }
  }

  const handleSearchResultClick = (result: SearchResult) => {
    setShowSearch(false)
    setSearchQuery('')
    router.push(result.href)
  }

  const getResultIcon = (type: SearchResult['type']) => {
    switch (type) {
      case 'product':
        return <Package className="h-4 w-4" />
      case 'order':
        return <ShoppingCart className="h-4 w-4" />
      case 'customer':
        return <UsersIcon className="h-4 w-4" />
    }
  }

  return (
    <header
      className={cn(
        'fixed top-0 end-0 z-30 flex h-16 items-center justify-between gap-2 border-b bg-background px-3 sm:px-4 transition-all duration-300 print:hidden',
        'start-0',
        sidebarCollapsed ? 'lg:start-16' : 'lg:start-64'
      )}
    >
      <Button
        variant="ghost"
        size="icon"
        className="shrink-0 lg:hidden"
        onClick={onMenuClick}
        aria-label={t('menu')}
      >
        <Menu className="h-5 w-5" />
      </Button>

      <div ref={searchRef} className="relative hidden min-w-0 flex-1 max-w-xl md:block">
        <Input
          placeholder={t('searchPlaceholder')}
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value)
            setShowSearch(true)
          }}
          onFocus={() => setShowSearch(true)}
          leftIcon={<Search className="h-4 w-4" />}
          className="w-full"
        />

        {showSearch && searchResults.length > 0 && (
          <div className="absolute top-full z-50 mt-2 w-full rounded-lg border bg-background shadow-lg">
            {searchResults.map((result) => (
              <button
                key={`${result.type}-${result.id}`}
                className="flex w-full items-center gap-3 px-4 py-3 text-start hover:bg-muted"
                onClick={() => handleSearchResultClick(result)}
              >
                <span className="text-muted-foreground">
                  {getResultIcon(result.type)}
                </span>
                <div>
                  <p className="text-sm font-medium">{result.title}</p>
                  {result.subtitle && (
                    <p className="text-xs text-muted-foreground">{result.subtitle}</p>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="ms-auto flex items-center gap-1 sm:gap-2">
        <div ref={notifyRef} className="relative">
          <Button
            variant="ghost"
            size="icon"
            className="relative"
            aria-label={locale === 'ar' ? 'الإشعارات' : locale === 'he' ? 'התראות' : 'Notifications'}
            aria-expanded={showNotifications}
            onClick={() => setShowNotifications((open) => !open)}
          >
            <Bell className="h-5 w-5" />
            {notifications.length > 0 && (
              <span className="absolute end-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] text-white">
                {notifications.length}
              </span>
            )}
          </Button>
          {showNotifications && (
            <div className="absolute end-0 top-full z-50 mt-2 w-72 rounded-lg border bg-background shadow-lg">
              <p className="border-b px-4 py-2 text-sm font-medium">
                {locale === 'ar' ? 'الإشعارات' : locale === 'he' ? 'התראות' : 'Notifications'}
              </p>
              {notifications.length === 0 ? (
                <p className="px-4 py-3 text-sm text-muted-foreground">
                  {locale === 'ar' ? 'لا توجد إشعارات جديدة.' : locale === 'he' ? 'אין התראות חדשות.' : 'No new notifications.'}
                </p>
              ) : (
                notifications.map((item) => (
                  <button
                    key={item.id}
                    className="flex w-full flex-col items-start px-4 py-2 text-start hover:bg-muted"
                    onClick={() => {
                      setShowNotifications(false)
                      router.push(`/${locale}${item.href}`)
                    }}
                  >
                    <span className="text-xs text-muted-foreground">
                      {item.kind === 'order'
                        ? locale === 'ar' ? 'طلب قيد الانتظار' : locale === 'he' ? 'הזמנה ממתינה' : 'Pending order'
                        : item.kind === 'cash'
                          ? locale === 'ar' ? 'تحصيل نقدي' : locale === 'he' ? 'גביית מזומן' : 'Cash to collect'
                          : item.kind === 'return'
                            ? locale === 'ar' ? 'طلب إرجاع' : locale === 'he' ? 'בקשת החזרה' : 'Return request'
                            : locale === 'ar' ? 'تنبيه مخزون' : locale === 'he' ? 'התראת מלאי' : 'Stock alert'}
                    </span>
                    <span className="text-sm font-medium">{item.title}</span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        <div ref={langMenuRef} className="relative">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShowLangMenu(!showLangMenu)}
          >
            <Globe className="h-5 w-5" />
          </Button>

          {showLangMenu && (
            <div className="absolute end-0 top-full z-50 mt-2 w-40 rounded-lg border bg-background shadow-lg">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  className={cn(
                    'flex w-full items-center px-4 py-2 text-sm hover:bg-muted',
                    locale === lang.code && 'bg-muted font-medium'
                  )}
                  onClick={() => handleLanguageChange(lang.code)}
                >
                  {lang.name}
                </button>
              ))}
            </div>
          )}
        </div>

        <div ref={userMenuRef} className="relative">
          <button
            className="flex items-center gap-2 rounded-lg px-2 py-2 hover:bg-muted sm:px-3"
            onClick={() => setShowUserMenu(!showUserMenu)}
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <User className="h-4 w-4" />
            </div>
            <span className="hidden max-w-[10rem] truncate text-sm font-medium md:block">
              {brandName}
            </span>
          </button>

          {showUserMenu && (
            <div className="absolute end-0 top-full z-50 mt-2 w-48 rounded-lg border bg-background shadow-lg">
              <div className="border-b px-4 py-3">
                <p className="text-sm font-medium">{brandName}</p>
                {user?.name && user.name !== brandName ? (
                  <p className="truncate text-xs text-muted-foreground">{user.name}</p>
                ) : null}
                <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
              </div>
              <button
                className="flex w-full items-center gap-2 px-4 py-2 text-sm text-destructive hover:bg-muted"
                onClick={handleLogout}
              >
                <LogOut className="h-4 w-4" />
                {tAuth('logout')}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
