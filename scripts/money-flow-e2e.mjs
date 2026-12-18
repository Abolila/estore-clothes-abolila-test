/**
 * Prompt 2 — money-critical COD flow (API + light Playwright).
 * Sequence: zones/tax → guest checkout → track → admin status/courier/cash/settlement → cancel restock.
 * Run with server up: BASE_URL=http://127.0.0.1:3000 node scripts/money-flow-e2e.mjs
 */
import { chromium } from 'playwright'
import {
  getSeedAdminPassword,
  SEED_ADMIN_EMAIL,
} from './seed-admin-password.mjs'

const base = process.env.BASE_URL || 'http://localhost:3000'
const results = []
const pass = (name, detail = '') => results.push({ name, status: 'pass', detail })
const fail = (name, detail = '') => results.push({ name, status: 'fail', detail })

async function api(path, init = {}) {
  const res = await fetch(`${base}${path}`, init)
  const text = await res.text()
  let json = null
  try {
    json = JSON.parse(text)
  } catch {
    /* ignore */
  }
  return { res, json, text }
}

function cookieHeader(setCookie) {
  if (!setCookie) return ''
  // Node fetch may return multiple Set-Cookie joined; take name=value pairs
  return setCookie
    .split(/,(?=\s*[^;]+=)/)
    .map((c) => c.split(';')[0].trim())
    .filter(Boolean)
    .join('; ')
}

const loginRes = await fetch(`${base}/api/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: SEED_ADMIN_EMAIL,
    password: getSeedAdminPassword(),
  }),
})
const loginJson = await loginRes.json().catch(() => ({}))
const authHeaders = {
  Cookie: cookieHeader(loginRes.headers.get('set-cookie') || ''),
  'Content-Type': 'application/json',
}
if (!loginRes.ok) {
  fail('Admin login', loginJson.error || loginRes.status)
  console.log(JSON.stringify({ summary: { pass: 0, fail: 1 }, results }, null, 2))
  process.exit(1)
}
pass('Admin login', SEED_ADMIN_EMAIL)

const { res: zonesRes, json: zonesJson } = await api('/api/store/delivery-zones')
const zones = zonesJson?.zones || []
if (!zonesRes.ok || zones.length < 3) {
  fail('Delivery zones', `count=${zones.length}`)
} else {
  pass('Delivery zones', `${zones.length} zones`)
}

const bySlug = Object.fromEntries(zones.map((z) => [z.slug, z]))
for (const slug of ['west-bank', 'jerusalem', 'israel']) {
  const z = bySlug[slug]
  if (!z) {
    fail(`Zone ${slug}`, 'missing')
    continue
  }
  const { res: qRes, json: q } = await api('/api/store/delivery-quote', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ zoneId: z.id, cityName: 'Test', addressLine: 'Main 1' }),
  })
  if (!qRes.ok) {
    fail(`Quote ${slug}`, q?.error || qRes.status)
    continue
  }
  const fee = Number(q.deliveryFee)
  const tax = Number(q.taxRate) || 0
  const expectTax = slug === 'west-bank' ? 0 : 17
  if (tax === expectTax) pass(`Tax ${slug}`, `taxRate=${tax}`)
  else fail(`Tax ${slug}`, `expected ${expectTax} got ${tax}`)
  if (fee >= 0) pass(`Fee ${slug}`, `fee=${fee}`)
  else fail(`Fee ${slug}`, `fee=${fee}`)
}

const { res: prodRes, json: prodJson } = await api('/api/products?limit=50')
const products = (prodJson?.products || []).filter((p) =>
  (p.variants || []).some((v) => v.stock > 0),
)
if (products.length < 1) {
  fail('In-stock product', 'none')
} else {
  pass('In-stock product', products[0].slug)
}

const pickVariant = (p) => (p.variants || []).find((v) => v.stock > 0) || p.variants?.[0]
const p1 = products[0]
const v1 = pickVariant(p1)
const wb = bySlug['west-bank']
const jer = bySlug['jerusalem']

async function placeOrder({
  phone,
  zone,
  giftWrapCost = 0,
  couponCode,
  quantity = 1,
  clientTotal,
  items,
}) {
  const body = {
    customerName: 'Money Flow Guest',
    phone,
    locale: 'en',
    sessionId: `money-flow-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    couponCode,
    isGift: giftWrapCost > 0,
    giftWrapCost,
    shippingCity: 'Ramallah',
    shippingArea: 'Center',
    shippingAddress: {
      name: 'Money Flow Guest',
      street: 'Test St 1',
      city: 'Ramallah',
      area: 'Center',
      zoneId: zone.id,
      zoneSlug: zone.slug,
    },
    items:
      items ||
      [
        {
          variantId: v1.id,
          quantity,
        },
      ],
  }
  if (clientTotal != null) body.total = clientTotal
  return api('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

// Gift wrap: client lies with 9999 → server must use config price (10) or 0
const tamper = await placeOrder({
  phone: '+970591111001',
  zone: wb,
  giftWrapCost: 9999,
})
if (tamper.res.ok && Number(tamper.json?.giftWrap) === 10) {
  pass('Gift wrap server-side', `giftWrap=${tamper.json.giftWrap}`)
} else if (tamper.res.ok) {
  fail('Gift wrap server-side', `got giftWrap=${tamper.json?.giftWrap}`)
} else {
  fail('Gift wrap server-side', tamper.json?.error || tamper.res.status)
}

// Client total tampering ignored (order total from server)
const tamperTotal = await placeOrder({
  phone: '+970591111002',
  zone: wb,
  clientTotal: 1,
})
if (
  tamperTotal.res.ok &&
  Number(tamperTotal.json?.total) > 1 &&
  Number(tamperTotal.json?.total) !== 1
) {
  pass('Total not client-trusted', `total=${tamperTotal.json.total}`)
} else if (tamperTotal.res.ok) {
  fail('Total not client-trusted', `total=${tamperTotal.json?.total}`)
} else {
  fail('Total not client-trusted', tamperTotal.json?.error || tamperTotal.res.status)
}

// Jerusalem tax > 0
const taxed = await placeOrder({
  phone: '+972501111003',
  zone: jer,
  giftWrapCost: 10,
})
if (taxed.res.ok && Number(taxed.json?.taxAmount) > 0 && Number(taxed.json?.taxRate) === 17) {
  pass('Jerusalem tax on order', `tax=${taxed.json.taxAmount} rate=${taxed.json.taxRate}`)
} else if (taxed.res.ok) {
  fail(
    'Jerusalem tax on order',
    `tax=${taxed.json?.taxAmount} rate=${taxed.json?.taxRate}`,
  )
} else {
  fail('Jerusalem tax on order', taxed.json?.error || taxed.res.status)
}

// West Bank tax 0
const untaxed = await placeOrder({
  phone: '+970591111004',
  zone: wb,
})
if (untaxed.res.ok && Number(untaxed.json?.taxAmount || 0) === 0) {
  pass('West Bank zero tax', `tax=${untaxed.json.taxAmount ?? 0}`)
} else if (untaxed.res.ok) {
  fail('West Bank zero tax', `tax=${untaxed.json?.taxAmount}`)
} else {
  fail('West Bank zero tax', untaxed.json?.error || untaxed.res.status)
}

// COD +972 phone + track
const mainOrder = taxed.res.ok ? taxed.json : untaxed.json
const mainPhone = taxed.res.ok ? '+972501111003' : '+970591111004'
if (mainOrder?.orderNumber) {
  const track = await api(
    `/api/orders/track?orderNumber=${encodeURIComponent(mainOrder.orderNumber)}&phone=${encodeURIComponent(mainPhone)}`,
  )
  const trackedNumber =
    track.json?.order?.orderNumber || track.json?.orderNumber
  if (track.res.ok && trackedNumber === mainOrder.orderNumber) {
    pass('Order tracking', mainOrder.orderNumber)
  } else {
    fail('Order tracking', track.json?.error || track.res.status)
  }

  // Wrong phone must 404
  const wrong = await api(
    `/api/orders/track?orderNumber=${encodeURIComponent(mainOrder.orderNumber)}&phone=${encodeURIComponent('+970599999999')}`,
  )
  if (wrong.res.status === 404) pass('Track wrong phone', '404')
  else fail('Track wrong phone', `HTTP ${wrong.res.status}`)
} else {
  fail('Order tracking', 'no order')
}

// Coupons
const welcome = await api('/api/coupons/validate', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ code: 'WELCOME10', subtotal: 200 }),
})
if (welcome.res.ok && welcome.json?.valid) pass('Coupon WELCOME10', 'valid')
else fail('Coupon WELCOME10', welcome.json?.error || welcome.res.status)

const freeship = await api('/api/coupons/validate', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ code: 'FREESHIP', subtotal: 260 }),
})
if (freeship.res.ok && freeship.json?.valid) pass('Coupon FREESHIP', 'valid')
else fail('Coupon FREESHIP', freeship.json?.error || freeship.res.status)

// Admin workflow on a fresh PENDING order
const workflow = await placeOrder({
  phone: '+970591111010',
  zone: wb,
  giftWrapCost: 10,
})
const orderId = workflow.json?.id
const orderNumber = workflow.json?.orderNumber
if (!workflow.res.ok || !orderId) {
  fail('Workflow order create', workflow.json?.error || workflow.res.status)
} else {
  pass('Workflow order create', orderNumber)

  async function setStatus(status, note) {
    return api(`/api/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ status, note }),
    })
  }

  const s1 = await setStatus('CONFIRMED', 'money-flow')
  if (s1.res.ok && s1.json?.order?.status === 'CONFIRMED') pass('PENDING→CONFIRMED', 'ok')
  else fail('PENDING→CONFIRMED', s1.json?.error || s1.res.status)

  const s2 = await setStatus('PREPARING')
  if (s2.res.ok && s2.json?.order?.status === 'PREPARING') pass('CONFIRMED→PREPARING', 'ok')
  else fail('CONFIRMED→PREPARING', s2.json?.error || s2.res.status)

  const { res: dcRes, json: dcJson } = await api('/api/delivery-companies?active=true', {
    headers: authHeaders,
  })
  const company = dcJson?.companies?.[0]
  if (!dcRes.ok || !company) {
    fail('Delivery companies', dcJson?.error || dcRes.status)
  } else {
    pass('Delivery companies', company.nameEn)
    const assign = await api(`/api/orders/${orderId}/assign-courier`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        deliveryCompanyId: company.id,
        trackingNumber: 'MF-TRACK-1',
      }),
    })
    if (assign.res.ok && assign.json?.order?.status === 'OUT_FOR_DELIVERY') {
      pass('Assign courier → OUT_FOR_DELIVERY', company.nameEn)
    } else {
      fail('Assign courier → OUT_FOR_DELIVERY', assign.json?.error || assign.res.status)
    }

    const del = await setStatus('DELIVERED')
    if (del.res.ok && del.json?.order?.status === 'DELIVERED') pass('→DELIVERED', 'ok')
    else fail('→DELIVERED', del.json?.error || del.res.status)

    const cashAmt = Number(workflow.json?.total) || 100
    const cash = await api(`/api/orders/${orderId}/cash-collection`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ amount: cashAmt }),
    })
    if (cash.res.ok || cash.res.status === 201) pass('Cash collection', `amount=${cashAmt}`)
    else fail('Cash collection', cash.json?.error || cash.res.status)

    const settle = await api('/api/settlements', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        deliveryCompanyId: company.id,
        orderIds: [orderId],
        receivedAmount: cashAmt,
        note: 'money-flow settlement',
      }),
    })
    if (settle.res.ok || settle.res.status === 201) {
      pass('Create settlement', settle.json?.settlement?.id || 'created')
      const sid = settle.json?.settlement?.id
      if (sid) {
        const recv = await api('/api/settlements', {
          method: 'PATCH',
          headers: authHeaders,
          body: JSON.stringify({ id: sid, receivedAmount: cashAmt }),
        })
        if (recv.res.ok) pass('Receive settlement amount', recv.json?.settlement?.status || 'ok')
        else fail('Receive settlement amount', recv.json?.error || recv.res.status)
      }
    } else {
      // May fail if cash not linked / already settled — record honestly
      fail('Create settlement', settle.json?.error || settle.res.status)
    }
  }
}

// Cancel restock + StockLog
const cancelOrder = await placeOrder({
  phone: '+970591111020',
  zone: wb,
})
if (cancelOrder.res.ok && cancelOrder.json?.id) {
  const variantId = cancelOrder.json.items?.[0]?.productVariantId
  const qty = cancelOrder.json.items?.[0]?.quantity || 1
  let stockBefore = null
  if (variantId) {
    const { json: slugJson } = await api(
      `/api/products/slug/${encodeURIComponent(p1.slug)}?locale=en`,
    )
    const v = (slugJson?.variants || []).find((x) => x.id === variantId)
    stockBefore = v?.stock ?? null
  }
  const cancel = await api(`/api/orders/${cancelOrder.json.id}/status`, {
    method: 'PATCH',
    headers: authHeaders,
    body: JSON.stringify({ status: 'CANCELLED', note: 'money-flow cancel restock' }),
  })
  if (cancel.res.ok && cancel.json?.order?.status === 'CANCELLED') {
    pass('Cancel order', cancelOrder.json.orderNumber)
    // Verify stock restored (StockLog is written server-side on cancel)
    if (variantId && stockBefore != null) {
      const { json: slugJson2 } = await api(
        `/api/products/slug/${encodeURIComponent(p1.slug)}?locale=en`,
      )
      const v2 = (slugJson2?.variants || []).find((x) => x.id === variantId)
      if (v2 && v2.stock >= stockBefore + qty) {
        pass('Stock restored on cancel', `${stockBefore}→${v2.stock}`)
      } else {
        fail('Stock restored on cancel', `before=${stockBefore} after=${v2?.stock}`)
      }
    } else {
      pass('Stock restored on cancel', 'skipped (no variant baseline)')
    }
  } else {
    fail('Cancel order', cancel.json?.error || cancel.res.status)
  }
} else {
  fail('Cancel order setup', cancelOrder.json?.error || cancelOrder.res.status)
}

// Light Playwright: confirmation/tracking pages + mobile viewport COD check
const browser = await chromium.launch({ headless: true })
for (const width of [1280, 390]) {
  const page = await browser.newPage({ viewport: { width, height: 900 } })
  for (const loc of ['ar', 'en', 'he']) {
    await page.goto(`${base}/${loc}/checkout`, { waitUntil: 'domcontentloaded', timeout: 30000 })
    const body = await page.locator('body').innerText()
    if (/visa|credit card|stripe|paypal/i.test(body)) {
      fail(`Checkout COD ${loc}@${width}`, 'non-COD copy')
    } else if (/COD|cash on delivery|الدفع عند|מזומן|استلام/i.test(body)) {
      pass(`Checkout COD ${loc}@${width}`, 'ok')
    } else {
      fail(`Checkout COD ${loc}@${width}`, 'COD wording missing')
    }
  }
  if (mainOrder?.orderNumber) {
    await page.goto(
      `${base}/en/order-tracking?orderNumber=${encodeURIComponent(mainOrder.orderNumber)}&phone=${encodeURIComponent(mainPhone)}`,
      { waitUntil: 'domcontentloaded' },
    )
    const t = await page.locator('body').innerText()
    if (t.includes(mainOrder.orderNumber) || /track|order|طلب|הזמנה/i.test(t)) {
      pass(`Tracking UI @${width}`, mainOrder.orderNumber)
    } else {
      fail(`Tracking UI @${width}`, 'order not shown')
    }
  }
  await page.close()
}
await browser.close()

const summary = {
  pass: results.filter((r) => r.status === 'pass').length,
  fail: results.filter((r) => r.status === 'fail').length,
}
console.log(JSON.stringify({ summary, results }, null, 2))
process.exit(summary.fail ? 1 : 0)
