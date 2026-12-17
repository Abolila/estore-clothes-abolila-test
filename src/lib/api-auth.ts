import { NextResponse } from 'next/server'
import { getSession, type AuthUser } from './auth'
import { hasPermission, isAdminPanelRole, type Permission } from './permissions'

export async function requireSession(): Promise<
  { user: AuthUser } | NextResponse
> {
  const user = await getSession()
  if (!user || !isAdminPanelRole(user.role)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  return { user }
}

export async function requirePermission(
  permission: Permission
): Promise<{ user: AuthUser } | NextResponse> {
  const result = await requireSession()
  if (result instanceof NextResponse) return result
  if (!hasPermission(result.user.role, permission)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  return result
}