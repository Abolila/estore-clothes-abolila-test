'use client'

import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Sidebar } from './Sidebar'
import { Header } from './Header'
import { cn } from '@/lib/utils'
import { storeDisplayName } from '@/lib/delivery'

export function AdminShell({
  locale,
  role,
  storeSettings,
  user,
  children,
}: {
  locale: string
  role: string
  storeSettings?: Record<string, string>
  user: {
    name: string
    email: string
    role: string
  }
  children: React.ReactNode
}) {
  const tCommon = useTranslations('common')
  const brandName = storeDisplayName(storeSettings || {}, locale)
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 1024) setMobileOpen(false)
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    if (!mobileOpen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [mobileOpen])

  return (
    <div className="min-h-screen bg-muted/30">
      {mobileOpen ? (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-black/50 lg:hidden print:hidden"
          aria-label={tCommon('close')}
          onClick={() => setMobileOpen(false)}
        />
      ) : null}

      <Sidebar
        locale={locale}
        role={role}
        storeSettings={storeSettings}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onToggleCollapsed={() => setCollapsed((value) => !value)}
        onNavigate={() => setMobileOpen(false)}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <Header
        locale={locale}
        user={user}
        brandName={brandName}
        sidebarCollapsed={collapsed}
        onMenuClick={() => setMobileOpen(true)}
      />

      <main
        className={cn(
          'min-w-0 overflow-x-hidden pt-16 print:ms-0 print:overflow-visible print:pt-0',
          collapsed ? 'lg:ms-16' : 'lg:ms-64'
        )}
      >
        <div className="min-w-0 p-4 sm:p-6 print:p-0">{children}</div>
      </main>
    </div>
  )
}
