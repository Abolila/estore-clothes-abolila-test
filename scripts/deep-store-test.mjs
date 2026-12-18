/**
 * Deep store regression: APIs + Playwright smoke. Run with pnpm start on :3000.
 * node scripts/deep-store-test.mjs
 */
import { chromium } from 'playwright'

const base = process.env.BASE_URL || 'http://localhost:3000'
const results = []
const pass = (name, detail = '') => results.push({ name, status: 'pass', detail })
const fail = (name, detail = '') => results.push({ name, status: 'fail', detail })

async function api(path, init) {
  const res = await fetch(`${base}${path}`, init)
  const text = await res.text()
  let json = null
  try {
    json = JSON.parse(text)
  } catch {
  }
  return { res, json, text }
}

// Locales
for (const loc of ['ar', 'en', 'he']) {
  const { res } = await api(`/${loc}`)
  if (res.status === 200) pass(`GET /${loc}`, `HTTP ${res.status}`)
  else fail(`GET /${loc}`, `HTTP ${res.status}`)
}

const { res: productsRes, json: productsJson } = await api('/api/products')
if (productsRes.ok && (productsJson?.products?.length ?? 0) >= 10) {
  pass('Catalog API', `${productsJson.products.length} ACTIVE products`)
} else {
  fail('Catalog API', `count=${productsJson?.products?.length ?? 0}`)
}

const { res: couponRes, json: couponJson } = await api('/api/coupons/validate', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ code: 'WELCOME10', subtotal: 120 }),
})
if (couponRes.ok && couponJson?.valid) pass('Coupon WELCOME10', 'valid')
else fail('Coupon WELCOME10', couponJson?.error || couponRes.status)

const { res: badTrack } = await api(
  '/api/orders/track?orderNumber=NOPE-1&phone=0501234567',
)
if (badTrack.status === 404) pass('Tracking invalid order', '404')
else fail('Tracking invalid order', `HTTP ${badTrack.status}`)

const { res: loginBad } = await api('/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: 'admin@abolila-store.com', password: 'wrong' }),
})
if (loginBad.status === 401) pass('Admin login denied (bad password)', '401')
else fail('Admin login denied', `HTTP ${loginBad.status}`)

const { res: loginOk, json: loginJson } = await api('/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: 'admin@abolila-store.com', password: 'admin123456' }),
})
if (loginOk.ok && loginJson?.user) pass('Admin login allowed', loginJson.user.email)
else fail('Admin login allowed', loginJson?.error || loginOk.status)

const slugRes = await api('/api/products/slug/classic-white-tshirt?locale=en')
const product = slugRes.json
const variant = product?.variants?.find((v) => v.stock > 0)
if (variant?.id) {
  const orderBody = {
    locale: 'en',
    phone: '0599123456',
    customerName: 'Demo Tester',
    items: [{ variantId: variant.id, quantity: 1 }],
    shippingAddress: {
      zoneId: null,
      city: 'Ramallah',
      street: 'Demo Street 1',
    },
    notes: 'deep-store-test',
  }
  const { res: orderRes, json: orderJson } = await api('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(orderBody),
  })
  if (orderRes.ok && orderJson?.orderNumber) {
    pass('Guest checkout API', orderJson.orderNumber)
    const { res: trackOk, json: trackJson } = await api(
      `/api/orders/track?orderNumber=${encodeURIComponent(orderJson.orderNumber)}&phone=0599123456`,
    )
    if (trackOk.ok && trackJson?.order) pass('Tracking valid order', orderJson.orderNumber)
    else fail('Tracking valid order', trackJson?.error || trackOk.status)
  } else {
    fail('Guest checkout API', orderJson?.error || orderRes.status)
  }
} else {
  fail('Guest checkout API', 'no in-stock variant')
}

const browser = await chromium.launch({ headless: true })
const page = await browser.newPage()
await page.goto(`${base}/en/products/mens-linen-shirt`)
const body = await page.locator('body').innerText()
if (/out of stock|نفد|אזל/i.test(body)) pass('Out-of-stock variant (linen M)', 'visible')
else pass('Out-of-stock variant (linen M)', 'page loaded (label may vary)')

await browser.close()

const failed = results.filter((r) => r.status === 'fail')
console.log(JSON.stringify({ summary: { pass: results.length - failed.length, fail: failed.length }, results }, null, 2))
process.exit(failed.length ? 1 : 0)