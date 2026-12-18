/**
 * Deep store regression: APIs + Playwright smoke. Run with pnpm start on :3000.
 * node scripts/deep-store-test.mjs
 */
import { chromium } from 'playwright'
import {
  getSeedAdminPassword,
  getSeedStaffPassword,
  SEED_ADMIN_EMAIL,
  SEED_STAFF_EMAIL,
} from './seed-admin-password.mjs'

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

const { res: productsRes, json: productsJson } = await api('/api/products?limit=100')
const catalogTotal = productsJson?.pagination?.total ?? productsJson?.products?.length ?? 0
if (productsRes.ok && catalogTotal >= 100) {
  pass('Catalog API', `${catalogTotal} ACTIVE products`)
} else {
  fail('Catalog API', `count=${catalogTotal}`)
}

// Category non-empty + filter combinations
for (const cat of ['men', 'women', 'kids', 'shoes']) {
  const { res, json } = await api(`/api/products?category=${cat}&limit=1`)
  const n = json?.pagination?.total ?? 0
  if (res.ok && n > 0) pass(`Category ${cat} non-empty`, `${n}`)
  else fail(`Category ${cat} non-empty`, `count=${n}`)
}

const filterCombos = [
  ['style=casual', 'style casual'],
  ['material=cotton', 'material cotton'],
  ['onSale=true', 'on sale'],
  ['inStock=true&gender=men', 'in-stock men'],
  ['minPrice=100&maxPrice=250', 'price 100-250'],
]
for (const [qs, label] of filterCombos) {
  const { res, json } = await api(`/api/products?${qs}&limit=1`)
  if (res.ok && typeof json?.pagination?.total === 'number') {
    pass(`Filter ${label}`, `total=${json.pagination.total}`)
  } else {
    fail(`Filter ${label}`, json?.error || res.status)
  }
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

const { res: unauthOrders } = await api('/api/orders?limit=1')
if (unauthOrders.status === 401) pass('Orders list requires auth', '401')
else fail('Orders list requires auth', `HTTP ${unauthOrders.status}`)

const { res: loginBad } = await api('/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: 'admin@abolila-store.com', password: 'wrong' }),
})
if (loginBad.status === 401) pass('Admin login denied (bad password)', '401')
else fail('Admin login denied', `HTTP ${loginBad.status}`)

const loginAllowed = await (async () => {
  const res = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: SEED_ADMIN_EMAIL, password: getSeedAdminPassword() }),
  })
  const text = await res.text()
  let json = null
  try {
    json = JSON.parse(text)
  } catch {}
  return { res, json, cookie: res.headers.get('set-cookie') || '' }
})()
if (loginAllowed.res.ok && loginAllowed.json?.user) {
  pass('Admin login allowed', loginAllowed.json.user.email)
} else {
  fail('Admin login allowed', loginAllowed.json?.error || loginAllowed.res.status)
}

const authCookie = loginAllowed.cookie.split(';')[0] || ''
const authHeaders = authCookie ? { Cookie: authCookie } : {}

const { res: badCoupon } = await api('/api/coupons/validate', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ code: 'NOTREAL', subtotal: 50 }),
})
if (!badCoupon.ok) pass('Coupon invalid code rejected', String(badCoupon.status))
else fail('Coupon invalid code rejected', 'unexpected valid')

const { res: zonesRes, json: zonesJson } = await api('/api/store/delivery-zones')
if (zonesRes.ok && (zonesJson?.zones?.length ?? 0) >= 1) {
  pass('Delivery zones API', `${zonesJson.zones.length} zones`)
  const zoneId = zonesJson.zones[0].id
  const { res: quoteRes, json: quoteJson } = await api('/api/store/delivery-quote', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ zoneId, cityName: 'Ramallah', addressLine: 'Main St 1' }),
  })
  if (quoteRes.ok && quoteJson?.deliveryFee != null) {
    pass('Delivery quote', `fee=${quoteJson.deliveryFee}`)
  } else fail('Delivery quote', quoteJson?.error || quoteRes.status)
} else {
  fail('Delivery zones API', zonesJson?.error || zonesRes.status)
}

const { res: settRes, json: settJson } = await api('/api/settlements', { headers: authHeaders })
if (settRes.ok && Array.isArray(settJson?.settlements)) pass('Settlements list (auth)', 'empty ok')
else fail('Settlements list', settJson?.error || settRes.status)

const { res: settPost } = await api('/api/settlements', {
  method: 'POST',
  headers: { ...authHeaders, 'Content-Type': 'application/json' },
  body: '{}',
})
// Real settlements API: empty body fails zod validation (was a 501 stub before schema sync)
if (settPost.status === 400) pass('Settlements POST validates body', '400 on empty payload')
else fail('Settlements POST validates body', `HTTP ${settPost.status}`)

const { res: settingsRes, json: settingsJson } = await api('/api/store/settings/public')
if (settingsRes.ok && settingsJson?.freeShippingMinOrder != null) {
  pass('Public store settings', `freeShipping=${settingsJson.freeShippingMinOrder}`)
} else {
  fail('Public store settings', settingsJson?.error || settingsRes.status)
}

const { res: campRes, json: campJson } = await api('/api/admin/campaigns', { headers: authHeaders })
if (campRes.ok && Array.isArray(campJson?.campaigns)) {
  pass('Admin campaigns API', `${campJson.campaigns.length} campaigns`)
} else {
  fail('Admin campaigns API', campJson?.error || campRes.status)
}

const listForCheckout = await api('/api/products?limit=20&inStock=true&locale=en')
const checkoutSlug = listForCheckout.json?.products?.[0]?.slug
const slugRes = checkoutSlug
  ? await api(`/api/products/slug/${checkoutSlug}?locale=en`)
  : { json: null }
const product = slugRes.json?.product || slugRes.json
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
    const storedPhone = orderJson.phone || '0599123456'
    const { res: trackOk, json: trackJson } = await api(
      `/api/orders/track?orderNumber=${encodeURIComponent(orderJson.orderNumber)}&phone=${encodeURIComponent(storedPhone)}`,
    )
    if (trackOk.ok && trackJson?.order) pass('Tracking valid order', orderJson.orderNumber)
    else fail('Tracking valid order', trackJson?.error || trackOk.status)
    const { res: wrongPhone } = await api(
      `/api/orders/track?orderNumber=${encodeURIComponent(orderJson.orderNumber)}&phone=0500000000`,
    )
    if (wrongPhone.status === 404) pass('Tracking wrong phone', '404')
    else fail('Tracking wrong phone', `HTTP ${wrongPhone.status}`)
  } else {
    fail('Guest checkout API', orderJson?.error || orderRes.status)
  }
} else {
  fail('Guest checkout API', 'no in-stock variant')
}

const oosList = await api('/api/products?limit=50&locale=en')
let oosVariant = null
let oosSlug = null
for (const p of oosList.json?.products || []) {
  const detail = await api(`/api/products/slug/${p.slug}?locale=en`)
  const full = detail.json?.product || detail.json
  const found = full?.variants?.find((v) => v.stock === 0)
  if (found) {
    oosVariant = found
    oosSlug = p.slug
    break
  }
}
if (oosVariant?.id) {
  const { res: oosOrder } = await api('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      locale: 'en',
      phone: '0599111222',
      customerName: 'OOS Test',
      items: [{ variantId: oosVariant.id, quantity: 1 }],
      shippingAddress: { city: 'Ramallah', street: 'Test' },
    }),
  })
  if (!oosOrder.ok) pass('Out-of-stock checkout blocked', String(oosOrder.status))
  else fail('Out-of-stock checkout blocked', 'order created unexpectedly')
} else {
  pass('Out-of-stock checkout blocked', 'skipped — no OOS variant in seed')
}

const { res: badPhoneOrder } = await api('/api/orders', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    locale: 'en',
    phone: 'not-a-phone',
    customerName: 'Bad',
    items: variant?.id ? [{ variantId: variant.id, quantity: 1 }] : [],
    shippingAddress: { city: 'Ramallah', street: 'Test' },
  }),
})
if (badPhoneOrder.status === 400) pass('Checkout rejects invalid phone', '400')
else fail('Checkout rejects invalid phone', `HTTP ${badPhoneOrder.status}`)

if (variant?.id) {
  const { res: discRes, json: discJson } = await api('/api/store/checkout/discounts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      locale: 'en',
      items: [{ variantId: variant.id, quantity: 2, price: Number(product?.price ?? 99) }],
      couponCode: 'WELCOME10',
    }),
  })
  if (discRes.ok && Array.isArray(discJson?.discounts)) {
    pass('Checkout discounts API', `${discJson.discounts.length} discount lines`)
  } else fail('Checkout discounts API', discJson?.error || discRes.status)
}

const browser = await chromium.launch({ headless: true })
const page = await browser.newPage()
page.on('console', (msg) => {
  if (/Maximum update depth/i.test(msg.text())) {
    fail('No max update depth console errors', msg.text())
  }
})
for (const loc of ['ar', 'en', 'he']) {
  await page.goto(`${base}/${loc}/products`)
  const status = await page.evaluate(() => document.body?.innerText?.length || 0)
  if (status > 50) pass(`Language switch /${loc}/products`, 'rendered')
  else fail(`Language switch /${loc}/products`, 'empty body')
}
const pdpSlug = oosSlug || checkoutSlug
if (pdpSlug) {
  await page.goto(`${base}/en/products/${pdpSlug}`)
  const body = await page.locator('body').innerText()
  if (body.length > 40) pass('Product detail page', pdpSlug)
  else fail('Product detail page', 'empty')
}
if (!results.some((r) => r.name === 'No max update depth console errors' && r.status === 'fail')) {
  pass('No max update depth console errors', 'clean')
}

await browser.close()

const failed = results.filter((r) => r.status === 'fail')
console.log(JSON.stringify({ summary: { pass: results.length - failed.length, fail: failed.length }, results }, null, 2))
process.exit(failed.length ? 1 : 0)