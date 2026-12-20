'use client'

import {
  ADMIN_ROLES,
  ROLE_LABELS,
  buildPermissionMatrix,
  type AdminRole,
} from '@/lib/permissions'
import { adminCopy, permissionLabel } from '@/lib/admin-copy'

const matrix = buildPermissionMatrix()

const ROLE_NAMES: Record<string, Record<AdminRole, string>> = {
  ar: {
    SUPER_ADMIN: 'مشرف أعلى',
    ADMIN: 'مشرف',
    MANAGER: 'مدير',
    STAFF: 'موظف',
    WAREHOUSE: 'مستودع',
    SUPPORT: 'دعم',
    DEVELOPER: 'مطوّر',
  },
  he: {
    SUPER_ADMIN: 'מנהל על',
    ADMIN: 'מנהל',
    MANAGER: 'מנהל משמרת',
    STAFF: 'צוות',
    WAREHOUSE: 'מחסן',
    SUPPORT: 'תמיכה',
    DEVELOPER: 'מפתח',
  },
}

function roleLabel(role: AdminRole, locale: string) {
  return ROLE_NAMES[locale]?.[role] ?? ROLE_LABELS[role]
}

export function PermissionsMatrix({ locale }: { locale: string }) {
  const copy = adminCopy(locale)
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">{copy.permissions}</h1>
        <p className="text-muted-foreground">
          {copy.permissionsHint}
        </p>
      </div>

      <div className="space-y-3 md:hidden">
        {matrix.map((row) => (
          <div key={row.permission} className="rounded-lg border p-3">
            <p className="font-medium break-words">{permissionLabel(row.permission, locale)}</p>
            <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {ADMIN_ROLES.map((role) => {
                const allowed = row.roles.includes(role as AdminRole)
                return (
                  <li key={role} className="flex min-h-11 items-center justify-between gap-3 rounded-md bg-muted/40 px-3 py-2 text-sm">
                    <span className="min-w-0 break-words">{roleLabel(role, locale)}</span>
                    <span className={allowed ? 'text-green-600' : 'text-muted-foreground'} aria-label={allowed ? 'allowed' : 'denied'}>
                      {allowed ? '✓' : '—'}
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>

      <div className="hidden overflow-x-auto rounded-lg border md:block">
        <table className="w-full text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th className="px-3 py-2 text-start font-medium">{copy.permission}</th>
              {ADMIN_ROLES.map((role) => (
                <th key={role} className="px-2 py-2 text-center font-medium whitespace-nowrap">
                  {roleLabel(role, locale)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.map((row) => (
              <tr key={row.permission} className="border-t">
                <td className="px-3 py-2 text-sm">{permissionLabel(row.permission, locale)}</td>
                {ADMIN_ROLES.map((role) => {
                  const allowed = row.roles.includes(role as AdminRole)
                  return (
                    <td key={role} className="px-2 py-2 text-center">
                      {allowed ? (
                        <span className="text-green-600" aria-label="allowed">
                          ✓
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
