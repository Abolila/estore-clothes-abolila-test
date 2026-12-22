/**
 * Role-based access control for أبوليلى admin panel.
 *
 * Roles: SUPER_ADMIN, ADMIN, MANAGER, STAFF, WAREHOUSE, SUPPORT, DEVELOPER
 */

export const ADMIN_ROLES = [
  'SUPER_ADMIN',
  'ADMIN',
  'MANAGER',
  'STAFF',
  'WAREHOUSE',
  'SUPPORT',
  'DEVELOPER',
] as const

export type AdminRole = (typeof ADMIN_ROLES)[number]

export const PERMISSIONS = [
  'dashboard.view',
  'products.view',
  'products.create',
  'products.edit',
  'products.delete',
  'orders.view',
  'orders.update',
  'inventory.view',
  'inventory.adjust',
  'customers.view',
  'marketing.view',
  'marketing.edit',
  'reports.view',
  'ai.view',
  'ai.manage',
  'settings.view',
  'settings.edit',
  'translations.view',
  'translations.edit',
  'staff.view',
  'staff.manage',
  'audit.view',
  'delivery.view',
  'delivery.manage',
  'settlements.view',
  'settlements.manage',
] as const

export type Permission = (typeof PERMISSIONS)[number]

/** Legacy seed role maps to full super access */
export function normalizeRole(role: string): AdminRole | 'CUSTOMER' {
  if (role === 'ADMIN') return 'SUPER_ADMIN'
  if ((ADMIN_ROLES as readonly string[]).includes(role)) {
    return role as AdminRole
  }
  return 'CUSTOMER'
}

export function isAdminPanelRole(role: string): boolean {
  return normalizeRole(role) !== 'CUSTOMER'
}

const ALL: Permission[] = [...PERMISSIONS]

const ROLE_PERMISSIONS: Record<AdminRole, readonly Permission[]> = {
  SUPER_ADMIN: ALL,
  ADMIN: ALL,
  MANAGER: [
    'dashboard.view',
    'products.view',
    'products.create',
    'products.edit',
    'products.delete',
    'orders.view',
    'orders.update',
    'inventory.view',
    'inventory.adjust',
    'customers.view',
    'marketing.view',
    'marketing.edit',
    'reports.view',
    'delivery.view',
    'delivery.manage',
    'settlements.view',
    'settlements.manage',
  ],
  STAFF: ['dashboard.view', 'products.view', 'products.create', 'products.edit'],
  WAREHOUSE: [
    'dashboard.view',
    'inventory.view',
    'inventory.adjust',
    'orders.view',
    'orders.update',
    'delivery.view',
    'delivery.manage',
  ],
  SUPPORT: [
    'dashboard.view',
    'orders.view',
    'orders.update',
    'customers.view',
    'delivery.view',
  ],
  DEVELOPER: [
    'dashboard.view',
    'ai.view',
    'ai.manage',
    'translations.view',
    'translations.edit',
    'settings.view',
    'audit.view',
    'products.view',
  ],
}

export function getPermissionsForRole(role: string): Set<Permission> {
  const normalized = normalizeRole(role)
  if (normalized === 'CUSTOMER') return new Set()
  return new Set(ROLE_PERMISSIONS[normalized])
}

export function hasPermission(role: string, permission: Permission): boolean {
  return getPermissionsForRole(role).has(permission)
}

export type AdminRouteKey =
  | 'dashboard'
  | 'products'
  | 'orders'
  | 'preparation'
  | 'delivery'
  | 'settlements'
  | 'deliveryCompanies'
  | 'inventory'
  | 'receiving'
  | 'customers'
  | 'marketing'
  | 'reports'
  | 'returns'
  | 'stockAlerts'
  | 'media'
  | 'ai'
  | 'settings'
  | 'translations'
  | 'staff'
  | 'permissions'

const ROUTE_PERMISSION: Record<AdminRouteKey, Permission> = {
  dashboard: 'dashboard.view',
  products: 'products.view',
  orders: 'orders.view',
  preparation: 'delivery.view',
  delivery: 'delivery.manage',
  settlements: 'settlements.view',
  deliveryCompanies: 'delivery.manage',
  inventory: 'inventory.view',
  receiving: 'inventory.view',
  customers: 'customers.view',
  marketing: 'marketing.view',
  reports: 'reports.view',
  returns: 'orders.view',
  stockAlerts: 'orders.view',
  media: 'marketing.view',
  ai: 'ai.view',
  settings: 'settings.view',
  translations: 'translations.view',
  staff: 'staff.view',
  permissions: 'settings.view',
}

export function canAccessAdminRoute(role: string, route: AdminRouteKey): boolean {
  const permission = ROUTE_PERMISSION[route]
  return hasPermission(role, permission)
}

export const ROLE_LABELS: Record<AdminRole, string> = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
  MANAGER: 'Manager',
  STAFF: 'Staff',
  WAREHOUSE: 'Warehouse',
  SUPPORT: 'Support',
  DEVELOPER: 'Developer',
}

/** Matrix for settings UI: permission → roles that have it */
export function buildPermissionMatrix(): Array<{
  permission: Permission
  roles: AdminRole[]
}> {
  return PERMISSIONS.map((permission) => ({
    permission,
    roles: ADMIN_ROLES.filter((role) =>
      ROLE_PERMISSIONS[role].includes(permission)
    ),
  }))
}