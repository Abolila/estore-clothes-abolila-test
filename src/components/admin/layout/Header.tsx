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

  const searchRef = useRef<HTMLDivElement>(null)
  const userMenuRef = useRef<HTMLDivElement>(null)
  const langMenuRef = useRef<HTMLDivElement>(null)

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
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Mock search - replace with actual API call
  useEffect(() => {
    if (searchQuery.length < 2) {
      setSearchResults([])
      return
    }

    // Simulate search results
    const mockResults: SearchResult[] = [
      { type: 'product', id: '1', title: 'Product matching: ' + searchQuery, subtitle: 'SKU-001' },
      { type: 'order', id: '2', title: 'Order #ORD-' + searchQuery.toUpperCase(), subtitle: 'Pending' },
      { type: 'customer', id: '3', title: 'Customer: ' + searchQuery, subtitle: 'example@email.com' },
    ]
    setSearchResults(mockResults)
  }, [searchQuery])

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
    switch (result.type) {
      case 'product':
        router.push(`/${locale}/admin/products/${result.id}`)
        break
      case 'order':
        router.push(`/${locale}/admin/orders/${result.id}`)
        break
      case 'customer':
        router.push(`/${locale}/admin/customers/${result.id}`)
        break
    }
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
          placeholder={t('search') + '...'}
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
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          <span className="absolute end-1 top-1 h-2 w-2 rounded-full bg-destructive" />
        </Button>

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
