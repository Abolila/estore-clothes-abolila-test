'use client'

import {
  ADMIN_ROLES,
  ROLE_LABELS,
  buildPermissionMatrix,
  type AdminRole,
} from '@/lib/permissions'

const matrix = buildPermissionMatrix()

export function PermissionsMatrix() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Permissions matrix</h1>
        <p className="text-muted-foreground">
          Roles: Super Admin, Admin, Manager, Staff, Warehouse, Support, Developer. Staff can add
          products without reports, settings, or staff management.
        </p>
      </div>
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th className="px-3 py-2 text-start font-medium">Permission</th>
              {ADMIN_ROLES.map((role) => (
                <th key={role} className="px-2 py-2 text-center font-medium whitespace-nowrap">
                  {ROLE_LABELS[role]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.map((row) => (
              <tr key={row.permission} className="border-t">
                <td className="px-3 py-2 font-mono text-xs">{row.permission}</td>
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