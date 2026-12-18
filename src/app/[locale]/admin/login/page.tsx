/**
 * @fileoverview Admin login page
 * 
 * Features:
 * - Email/password authentication
 * - Form validation
 * - Error handling
 * - Redirect after login
 * 
 * @module app/[locale]/admin/login/page
 */

'use client'

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { Tag, Mail, Lock } from 'lucide-react'
import { Button } from '@/components/admin/ui/Button'
import { Input } from '@/components/admin/ui/Input'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/admin/ui/Card'

interface LoginPageProps {
  params: { locale: string }
}

/**
 * Admin login page component
 */
export default function LoginPage({ params: { locale } }: LoginPageProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const router = useRouter()
  const searchParams = useSearchParams()
  const t = useTranslations('auth')

  const rawRedirect = searchParams.get('redirect')
  const redirectUrl = (() => {
    const fallback = `/${locale}/admin`
    if (!rawRedirect) return fallback
    // Block open redirects: only same-origin relative admin paths.
    if (
      !rawRedirect.startsWith('/') ||
      rawRedirect.startsWith('//') ||
      rawRedirect.includes('://') ||
      !rawRedirect.startsWith(`/${locale}/admin`)
    ) {
      return fallback
    }
    return rawRedirect
  })()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || t('invalidCredentials'))
      }

      router.push(redirectUrl)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('invalidCredentials'))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary">
            <Tag className="h-8 w-8 text-primary-foreground" />
          </div>
          <CardTitle className="text-2xl">{t('loginTitle')}</CardTitle>
          <CardDescription>{t('loginSubtitle')}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
                {error}
              </div>
            )}

            <Input
              label={t('email')}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@abolila-store.com"
              leftIcon={<Mail className="h-4 w-4" />}
              required
              autoFocus
            />

            <Input
              label={t('password')}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              leftIcon={<Lock className="h-4 w-4" />}
              required
            />

            <Button type="submit" className="w-full" isLoading={isLoading}>
              {t('login')}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
