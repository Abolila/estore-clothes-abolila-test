/**
 * Publish-security negative tests: exit 1 if protected APIs accept unauthenticated writes
 * or leak orders without staff auth / guest phone verification.
 *
 * Prior test suite (full-flow, extended-screen, deep-store) focused on happy-path UI;
 * exhaustive-ui-api-pass only checked GET /api/orders without auth — not writes, track/phone,
 * or JWT source defaults.
 */
import { readFileSync } from 'node:fs'

const base = process.env.TEST_BASE_URL || 'http://127.0.0.1:3000'
const failures = []

function fail(msg) {
  failures.push(msg)
}

function staticChecks() {
  const authTs = readFileSync('src/lib/auth.ts', 'utf8')
  if (
    authTs.includes('your-secret-key-change-in-production') ||
    /JWT_SECRET\s*=\s*process\.env\.JWT_SECRET\s*\|\|/.test(authTs)
  ) {
    fail('static: src/lib/auth.ts must not ship a JWT_SECRET fallback string')
  }

  const imageAi = readFileSync('apps/image-ai/main.py', 'utf8')
  if (!imageAi.includes('require_image_ai_api_key')) {
    fail('static: apps/image-ai/main.py must require API key on /api routes')
  }

  const publishSetup = readFileSync('scripts/publish-db-setup.mjs', 'utf8')
  if (publishSetup.includes('prisma db seed') && !publishSetup.includes('seed-if-empty')) {
    fail('static: publish-db-setup must use seed-if-empty, not unconditional db seed')
  }
}

async function httpStatus(method, path, { body } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  return res.status
}

async function runtimeChecks() {
  const cases = [
    { method: 'GET', path: '/api/orders', expected: 401 },
    { method: 'GET', path: '/api/orders?limit=2', expected: 401 },
    {
      method: 'GET',
      path: '/api/orders?orderNumber=ABL-20261218-9999',
      expected: 401,
      note: 'orderNumber alone must not list orders without staff auth',
    },
    { method: 'POST', path: '/api/products', expected: 401, body: { slug: 'evil', price: 1 } },
    {
      method: 'POST',
      path: '/api/translations',
      expected: 401,
      body: { key: 'evil', locale: 'en', value: 'x' },
    },
    {
      method: 'DELETE',
      path: '/api/translations',
      expected: 401,
      body: { key: 'evil', locale: 'en' },
    },
    {
      method: 'POST',
      path: '/api/attribute-templates',
      expected: 401,
      body: { slug: 'evil', name: 'Evil' },
    },
    {
      method: 'PUT',
      path: '/api/attribute-templates/cm4notreal00000000000000',
      expected: 401,
      body: { name: 'Evil' },
    },
    {
      method: 'DELETE',
      path: '/api/attribute-templates/cm4notreal00000000000000',
      expected: 401,
    },
    {
      method: 'PUT',
      path: '/api/product-attributes',
      expected: 401,
      body: { productId: 'x', values: [] },
    },
    {
      method: 'GET',
      path: '/api/orders/track?orderNumber=ABL-20261218-0001',
      expected: 400,
      note: 'track without phone must reject',
    },
  ]

  for (const c of cases) {
    const status = await httpStatus(c.method, c.path, { body: c.body })
    if (status !== c.expected) {
      fail(
        `runtime: ${c.method} ${c.path} expected HTTP ${c.expected}${c.note ? ` (${c.note})` : ''}, got ${status}`,
      )
    }
  }

  const loginRes = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@abolila-store.com', password: 'admin123456' }),
  })
  if (!loginRes.ok) {
    fail(`runtime: admin login for positive control failed HTTP ${loginRes.status}`)
    return
  }
  const cookie = loginRes.headers.get('set-cookie')?.split(';')[0] || ''
  const authed = await fetch(`${base}/api/orders?limit=1`, { headers: { Cookie: cookie } })
  if (authed.status !== 200) {
    fail(`runtime: authenticated GET /api/orders expected 200, got ${authed.status}`)
  }
}

staticChecks()
await runtimeChecks()

if (failures.length) {
  console.error('api-auth-negative FAIL (%d):', failures.length)
  for (const f of failures) console.error(' -', f)
  process.exit(1)
}

console.log(
  JSON.stringify(
    {
      ok: true,
      covered: [
        'GET /api/orders (list and orderNumber filter) requires staff auth',
        'POST /api/products, POST/DELETE /api/translations, attribute-templates, product-attributes require auth',
        'GET /api/orders/track requires phone + orderNumber',
        'No shipped JWT_SECRET default in auth.ts',
        'image-ai /api/* requires IMAGE_AI_API_KEY middleware',
        'publish build uses seed-if-empty',
      ],
    },
    null,
    2,
  ),
)