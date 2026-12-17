/**
 * @fileoverview Admin panel layout wrapper
 * 
 * This layout wraps all admin pages with:
 * - Sidebar navigation
 * - Header with search and user menu
 * - Authentication check
 * 
 * @module app/[locale]/admin/layout
 */

import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'
import { Sidebar } from '@/components/admin/layout/Sidebar'
import { Header } from '@/components/admin/layout/Header'

interface AdminLayoutProps {
  children: React.ReactNode
  params: { locale: string }
}

/**
 * Admin layout with sidebar and header
 * Redirects to login if not authenticated
 */
export default async function AdminLayout({
  children,
  params: { locale },
}: AdminLayoutProps) {
  const user = await getSession()

  // Skip auth check for login page
  const isLoginPage = false // Will be handled by middleware

  if (!user && !isLoginPage) {
    redirect(`/${locale}/admin/login`)
  }

  // Check for admin or staff role
  if (user && !['ADMIN', 'STAFF'].includes(user.role)) {
    redirect(`/${locale}`)
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <Sidebar locale={locale} />
      <Header
        locale={locale}
        user={user}
        sidebarCollapsed={false}
      />
      <main className="ms-64 pt-16">
        <div className="p-6">{children}</div>
      </main>
    </div>
  )
}
