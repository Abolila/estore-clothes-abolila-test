/**
 * Publish/security smoke: unauthenticated mutation endpoints must return 401/403.
 * Run with pnpm start on :3000.
 */
import { readFileSync } from 'node:fs'
import {
  getSeedAdminPassword,
  getSeedStaffPassword,
  SEED_ADMIN_EMAIL,
  SEED_STAFF_EMAIL,
} from './seed-admin-password.mjs'

const base = process.env.BASE_URL || process.env.TEST_BASE_URL || 'http://127.0.0.1:3000'
const failures = []

function staticChecks() {
  const authTs = readFileSync('src/lib/auth.ts', 'utf8')
  if (!authTs.includes('getJwtSecret')) {
    failures.push('static: auth.ts must use getJwtSecret()')
  }
  if (authTs.includes('your-secret-key-change-in-production')) {
    failures.push('static: auth.ts must not ship JWT fallback strings')
  }

  const jwtSecretTs = readFileSync('src/lib/jwt-secret.ts', 'utf8')
  if (jwtSecretTs.includes('DATABASE_URL') || jwtSecretTs.includes('abolila-jwt-v1')) {
    failures.push('static: jwt-secret must not derive the signing secret from DATABASE_URL')
  }
  if (!jwtSecretTs.includes('ensureJwtSecret') || !jwtSecretTs.includes('jwt_signing_secret')) {
    failures.push('static: jwt-secret must persist a generated signing secret when JWT_SECRET is unset')
  }

  const nextConfig = readFileSync('next.config.ts', 'utf8')
  if (!nextConfig.includes('@tailwindcss/turbopack')) {
    failures.push('static: next.config.ts must wire @tailwindcss/turbopack for CSS')
  }

  const activity = readFileSync('src/app/api/activity/route.ts', 'utf8')
  if (!activity.includes("requirePermission(\"reports.view\")")) {
    failures.push('static: GET /api/activity must require reports.view')
  }

  const imageAiPy = readFileSync('apps/image-ai/main.py', 'utf8')
  if (!imageAiPy.includes('require_image_ai_api_key')) {
    failures.push('static: image-ai must enforce API key on /api routes')
  }

  const orderStats = readFileSync('src/lib/customer-order-stats.ts', 'utf8')
  if (!orderStats.includes('resolveCustomerOrderStats')) {
    failures.push('static: customer-order-stats helper required')
  }

  const discounts = readFileSync('src/app/api/store/checkout/discounts/route.ts', 'utf8')
  if (discounts.includes('body.orderCount')) {
    failures.push('static: checkout discounts must not trust body.orderCount')
  }
  if (discounts.includes('body.customerId')) {
    failures.push('static: checkout discounts must not trust body.customerId')
  }
  if (!discounts.includes('loadCouponUsageCount') || !discounts.includes('userId: sessionUser?.id')) {
    failures.push('static: checkout discounts must load coupon usage and session customer id')
  }
  if (discounts.includes('couponUsageCount: new Map')) {
    failures.push('static: checkout discounts must not price coupons with an empty usage map')
  }

  const ordersRoute = readFileSync('src/app/api/orders/route.ts', 'utf8')
  if (!ordersRoute.includes('getCurrentUser()') || !ordersRoute.includes('checkRateLimit')) {
    failures.push('static: POST /api/orders must use session customer + rate limit')
  }
  if (!ordersRoute.includes('loadCouponUsageCount') || !ordersRoute.includes('userId: customerId')) {
    failures.push('static: POST /api/orders must load coupon usage and session customer id')
  }
  if (ordersRoute.includes('couponUsageCount: new Map')) {
    failures.push('static: POST /api/orders must not price coupons with an empty usage map')
  }
  if (!ordersRoute.includes('couponUsage.create')) {
    failures.push('static: POST /api/orders must record coupon usage')
  }
  if (/=\s*body[\s\S]{0,200}customerId/.test(ordersRoute) || /customerId[\s\S]{0,80}=\s*body/.test(ordersRoute)) {
    failures.push('static: POST /api/orders must not trust body.customerId')
  }

  const seedPw = readFileSync('src/lib/seed-admin-password.ts', 'utf8')
  if (seedPw.includes('DATABASE_URL') || seedPw.includes('createHash') || seedPw.includes('sha256')) {
    failures.push('static: seed-admin-password must not derive from DATABASE_URL')
  }
  if (!seedPw.includes('getSeedAdminPassword') || !seedPw.includes('SEED_ADMIN_PASSWORD')) {
    failures.push('static: seed-admin-password must require SEED_ADMIN_PASSWORD for admin')
  }

  const publishSetup = readFileSync('scripts/publish-db-setup.mjs', 'utf8')
  if (publishSetup.includes('accept-data-loss')) {
    failures.push('static: publish-db-setup must not use --accept-data-loss')
  }
  if (/\bprisma db seed\b/.test(publishSetup)) {
    failures.push('static: publish-db-setup must not run destructive prisma db seed')
  }
  if (!publishSetup.includes('db:seed:demo')) {
    failures.push('static: publish-db-setup must refresh via db:seed:demo')
  }
  if (!publishSetup.includes('sync-admin-password')) {
    failures.push('static: publish-db-setup must sync only the admin password hash')
  }

  const seedTs = readFileSync('prisma/seed.ts', 'utf8')
  for (const bad of ['admin123456', 'admin123', 'staff123']) {
    if (seedTs.includes(bad)) {
      failures.push(`static: prisma/seed.ts must not ship password literal ${bad}`)
    }
  }
  if (!seedTs.includes('getSeedAdminPassword')) {
    failures.push('static: prisma/seed.ts must use getSeedAdminPassword()')
  }

  const loginPage = readFileSync('src/app/[locale]/admin/login/page.tsx', 'utf8')
  if (!loginPage.includes('startsWith(`/${locale}/admin`)')) {
    failures.push('static: admin login redirect must stay under /{locale}/admin')
  }

  const syncAdmin = readFileSync('src/lib/sync-admin-password.ts', 'utf8')
  if (!syncAdmin.includes('SEED_ADMIN_PASSWORD') || !syncAdmin.includes('SEED_ADMIN_EMAIL')) {
    failures.push('static: admin password sync must read SEED_ADMIN_PASSWORD and target the admin email')
  }
  if (syncAdmin.includes('console.log') && /console\.log\([^)]*secret/.test(syncAdmin)) {
    failures.push('static: admin password sync must not log the secret')
  }
  if (/prisma\.user\.(delete|deleteMany|create)/.test(syncAdmin)) {
    failures.push('static: admin password sync must not create or delete users')
  }

  const loginRoute = readFileSync('src/app/api/auth/login/route.ts', 'utf8')
  if (!loginRoute.includes('syncAdminPasswordFromSecret')) {
    failures.push('static: login must sync the admin hash from SEED_ADMIN_PASSWORD when set')
  }
  if (!loginRoute.includes('checkLoginRateLimit')) {
    failures.push('static: login route must rate-limit attempts')
  }

  const registerRoute = readFileSync('src/app/api/auth/register/route.ts', 'utf8')
  if (!registerRoute.includes('checkRateLimit')) {
    failures.push('static: register route must rate-limit attempts')
  }
}

async function expectBlocked(name, path, init) {
  const res = await fetch(`${base}${path}`, init)
  if (res.status === 401 || res.status === 403) return
  failures.push(`${name}: expected 401/403 got ${res.status}`)
}

staticChecks()

await expectBlocked('GET /api/orders list', '/api/orders?limit=1')
await expectBlocked('GET /api/orders orderNumber', '/api/orders?orderNumber=ABL-1')
await expectBlocked('GET /api/activity analytics', '/api/activity?limit=1')
await expectBlocked('POST /api/translations', '/api/translations', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ key: 'x', locale: 'en', value: 'y' }),
})
await expectBlocked('DELETE /api/translations', '/api/translations', {
  method: 'DELETE',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ key: 'x', locale: 'en' }),
})
await expectBlocked('POST /api/products', '/api/products', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ slug: 'hack', price: 1 }),
})
await expectBlocked('POST /api/attribute-templates', '/api/attribute-templates', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ slug: 'x', name: 'X' }),
})
await expectBlocked('PUT /api/product-attributes', '/api/product-attributes', {
  method: 'PUT',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ productId: 'x', values: [] }),
})
await expectBlocked('POST /api/admin/ai/reload', '/api/admin/ai/reload', {
  method: 'POST',
})
await expectBlocked('POST image-ai proxy', '/api/admin/products/x/images/variations', {
  method: 'POST',
})
await expectBlocked('GET /api/settlements', '/api/settlements')
await expectBlocked('POST /api/settlements', '/api/settlements', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: '{}',
})
await expectBlocked('GET /api/delivery-companies', '/api/delivery-companies')
await expectBlocked('GET /api/admin/reports', '/api/admin/reports')
await expectBlocked('GET /api/admin/customers', '/api/admin/customers')
await expectBlocked('GET /api/admin/inventory', '/api/admin/inventory')
await expectBlocked('GET /api/admin/returns', '/api/admin/returns')
await expectBlocked('GET /api/admin/stock-alerts', '/api/admin/stock-alerts')
await expectBlocked('GET /api/admin/media', '/api/admin/media')
await expectBlocked('POST /api/admin/social', '/api/admin/social', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: '{}',
})

const trackNoPhone = await fetch(`${base}/api/orders/track?orderNumber=ABL-20261218-0001`)
if (trackNoPhone.status !== 400) {
  failures.push(`GET /api/orders/track without phone: expected 400 got ${trackNoPhone.status}`)
}

// Public returns must validate; empty body should not create a row
const returnsEmpty = await fetch(`${base}/api/returns`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: '{}',
})
if (returnsEmpty.status !== 400) {
  failures.push(`POST /api/returns empty: expected 400 got ${returnsEmpty.status}`)
}

const loginRes = await fetch(`${base}/api/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: SEED_ADMIN_EMAIL, password: getSeedAdminPassword() }),
})
const cookie = loginRes.headers.get('set-cookie')?.split(';')[0] || ''
if (!loginRes.ok) failures.push(`admin login: ${loginRes.status}`)

const authRes = await fetch(`${base}/api/orders?limit=1`, {
  headers: cookie ? { Cookie: cookie } : {},
})
if (!authRes.ok) failures.push(`admin GET /api/orders: ${authRes.status}`)

const badLookup = await fetch(`${base}/api/orders?orderNumber=ABL-TEST`, {
  headers: cookie ? { Cookie: cookie } : {},
})
if (badLookup.status !== 400) {
  failures.push(`admin orderNumber without phone: expected 400 got ${badLookup.status}`)
}

const activityAuth = await fetch(`${base}/api/activity?limit=1`, {
  headers: cookie ? { Cookie: cookie } : {},
})
if (!activityAuth.ok) {
  failures.push(`admin GET /api/activity: expected 200 got ${activityAuth.status}`)
}

if (failures.length) {
  console.error(JSON.stringify({ failures }, null, 2))
  process.exit(1)
}
console.log('security-api-smoke: all checks passed')