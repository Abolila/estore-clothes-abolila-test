'use client'

import {
  ADMIN_ROLES,
  ROLE_LABELS,
  buildPermissionMatrix,
  type AdminRole,
} from '@/lib/permissions'
import { adminCopy, permissionLabel } from '@/lib/admin-copy'

const matrix = buildPermissionMatrix()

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
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th className="px-3 py-2 text-start font-medium">{copy.permission}</th>
              {ADMIN_ROLES.map((role) => (
                <th key={role} className="px-2 py-2 text-center font-medium whitespace-nowrap">
                  {locale === 'ar'
                    ? ({ SUPER_ADMIN: 'مشرف أعلى', ADMIN: 'مشرف', MANAGER: 'مدير', STAFF: 'موظف', WAREHOUSE: 'مستودع', SUPPORT: 'دعم', DEVELOPER: 'مطوّر' } as Record<string, string>)[role]
                    : locale === 'he'
                      ? ({ SUPER_ADMIN: 'מנהל על', ADMIN: 'מנהל', MANAGER: 'מנהל משמרת', STAFF: 'צוות', WAREHOUSE: 'מחסן', SUPPORT: 'תמיכה', DEVELOPER: 'מפתח' } as Record<string, string>)[role]
                      : ROLE_LABELS[role]}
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