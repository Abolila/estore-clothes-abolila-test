/**
 * RBAC unit checks for permissions matrix. Run: pnpm exec tsx scripts/permissions-unit.ts
 */
import {
  hasPermission,
  canAccessAdminRoute,
  normalizeRole,
  getPermissionsForRole,
} from '../src/lib/permissions'

const failures: string[] = []

function assert(name: string, cond: boolean) {
  if (!cond) failures.push(name)
}

assert('legacy ADMIN → SUPER_ADMIN', normalizeRole('ADMIN') === 'SUPER_ADMIN')
assert('STAFF cannot marketing.edit', !hasPermission('STAFF', 'marketing.edit'))
assert('STAFF can products.view', hasPermission('STAFF', 'products.view'))
assert('SUPPORT orders.view', hasPermission('SUPPORT', 'orders.view'))
assert('WAREHOUSE delivery.manage', hasPermission('WAREHOUSE', 'delivery.manage'))
assert('WAREHOUSE inventory.adjust', hasPermission('WAREHOUSE', 'inventory.adjust'))
assert('DEVELOPER ai.manage', hasPermission('DEVELOPER', 'ai.manage'))
assert('CUSTOMER has no perms', getPermissionsForRole('CUSTOMER').size === 0)

assert(
  'STAFF blocked from settlements route',
  !canAccessAdminRoute('STAFF', 'settlements'),
)
assert('MANAGER marketing route', canAccessAdminRoute('MANAGER', 'marketing'))
assert('SUPPORT stock alerts route', canAccessAdminRoute('SUPPORT', 'stockAlerts'))
assert('STAFF blocked from stock alerts', !canAccessAdminRoute('STAFF', 'stockAlerts'))
assert('WAREHOUSE receiving route', canAccessAdminRoute('WAREHOUSE', 'receiving'))
assert('STAFF blocked from receiving', !canAccessAdminRoute('STAFF', 'receiving'))
assert('MANAGER receiving route', canAccessAdminRoute('MANAGER', 'receiving'))

if (failures.length) {
  console.error('permissions-unit FAIL', failures)
  process.exit(1)
}
console.log('permissions-unit: all checks passed')