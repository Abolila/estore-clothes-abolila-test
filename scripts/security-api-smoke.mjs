/**
 * Publish/security smoke: unauthenticated mutation endpoints must return 401/403.
 * Run with pnpm start on :3000.
 */
const base = process.env.BASE_URL || 'http://localhost:3000'
const failures = []

async function expectBlocked(name, path, init) {
  const res = await fetch(`${base}${path}`, init)
  if (res.status === 401 || res.status === 403) return
  failures.push(`${name}: expected 401/403 got ${res.status}`)
}

await expectBlocked('GET /api/orders list', '/api/orders?limit=1')
await expectBlocked('GET /api/orders orderNumber', '/api/orders?orderNumber=ABL-1')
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

const loginRes = await fetch(`${base}/api/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: 'admin@abolila-store.com', password: 'admin123456' }),
})
const cookie = loginRes.headers.get('set-cookie')?.split(';')[0] || ''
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

if (failures.length) {
  console.error(JSON.stringify({ failures }, null, 2))
  process.exit(1)
}
console.log('security-api-smoke: all checks passed')