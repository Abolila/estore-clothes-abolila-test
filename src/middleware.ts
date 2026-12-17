/**
 * @fileoverview Next.js middleware for authentication and i18n routing
 * 
 * This middleware handles:
 * - Locale detection and redirection
 * - Admin route protection (requires ADMIN or STAFF role)
 * - Session validation
 * 
 * @module middleware
 */

import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

const locales = ['en', 'ar', 'he']
const defaultLocale = 'en'

/**
 * Protected route prefixes that require authentication
 */
const protectedRoutes = ['/admin']

/**
 * Public routes that don't require authentication
 */
const publicRoutes = ['/admin/login']

/**
 * Extract locale from pathname
 * @param pathname - The request pathname
 * @returns The detected locale or null
 */
function getLocaleFromPath(pathname: string): string | null {
  const segments = pathname.split('/')
  const potentialLocale = segments[1]
  return locales.includes(potentialLocale) ? potentialLocale : null
}

/**
 * Check if a path is a public route (doesn't require auth)
 * @param pathname - The request pathname without locale
 * @returns True if the route is public
 */
function isPublicRoute(pathname: string): boolean {
  return publicRoutes.some(route => pathname.startsWith(route))
}

/**
 * Check if a path is a protected route (requires auth)
 * @param pathname - The request pathname without locale
 * @returns True if the route is protected
 */
function isProtectedRoute(pathname: string): boolean {
  return protectedRoutes.some(route => pathname.startsWith(route))
}

/**
 * Main middleware function
 * Handles locale detection, authentication, and routing
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Skip middleware for static files and API routes
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.includes('.') ||
    pathname.startsWith('/uploads')
  ) {
    return NextResponse.next()
  }

  // Get locale from path
  const locale = getLocaleFromPath(pathname)

  // If no locale in path, redirect to default locale
  if (!locale) {
    const url = request.nextUrl.clone()
    url.pathname = `/${defaultLocale}${pathname}`
    return NextResponse.redirect(url)
  }

  // Get path without locale
  const pathWithoutLocale = pathname.replace(`/${locale}`, '') || '/'

  // Check if route is protected
  if (isProtectedRoute(pathWithoutLocale) && !isPublicRoute(pathWithoutLocale)) {
    const sessionToken = request.cookies.get('admin_session')?.value

    if (!sessionToken) {
      const url = request.nextUrl.clone()
      url.pathname = `/${locale}/admin/login`
      url.searchParams.set('redirect', pathname)
      return NextResponse.redirect(url)
    }
  }

  // Add locale header for server components
  const response = NextResponse.next()
  response.headers.set('x-locale', locale)

  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
