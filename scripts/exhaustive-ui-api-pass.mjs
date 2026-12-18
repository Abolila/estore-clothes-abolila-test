/**
 * Exhaustive UI + API pass: links, scroll, overlays, timeouts, RBAC, full API matrix.
 * Requires: pnpm start on :3000, playwright chromium, seeded DB.
 */
import { chromium } from 'playwright'
import {
  getSeedAdminPassword,
  getSeedStaffPassword,
  SEED_ADMIN_EMAIL,
  SEED_STAFF_EMAIL,
} from './seed-admin-password.mjs'

const base = process.env.BASE_URL || 'http://localhost:3000'
const LOAD_MS = 15000
const API_MS = 12000
const issues = []
const stats = { routesOpened: 0, apisHit: 0, buttonsClicked: 0, linksChecked: 0 }

const note = (area, msg) => issues.push({ area, msg })

async function timedFetch(path, init = {}) {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), API_MS)
  const start = Date.now()
  try {
    const res = await fetch(`${base}${path}`, { ...init, signal: ctrl.signal })
    clearTimeout(t)
    return { res, ms: Date.now() - start, aborted: false }
  } catch (e) {
    clearTimeout(t)
    return {
      res: null,
      ms: Date.now() - start,
      aborted: e?.name === 'AbortError',
      error: String(e),
    }
  }
}

async function login(email, password) {
  const { res, json } = await (async () => {
    const r = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    const text = await r.text()
    let json = null
    try {
      json = JSON.parse(text)
    } catch {}
    return { res: r, json, cookie: r.headers.get('set-cookie') || '' }
  })()
  return { ok: res.ok, cookie: res.headers.get('set-cookie')?.split(';')[0] || '', json }
}

// --- API matrix ---
const publicGets = [
  '/api/products',
  '/api/categories',
  '/api/store/delivery-zones',
  '/api/store/settings/public',
  '/api/translations?locale=en',
]

for (const path of publicGets) {
  stats.apisHit++
  const { res, ms, aborted } = await timedFetch(path)
  if (aborted) note('api-timeout', `${path} aborted>${API_MS}ms`)
  else if (!res?.ok) note('api', `${path} HTTP ${res?.status}`)
  else if (ms > API_MS) note('api-slow', `${path} ${ms}ms`)
}

const admin = await login(SEED_ADMIN_EMAIL, getSeedAdminPassword())
const staff = await login(SEED_STAFF_EMAIL, getSeedStaffPassword())
const adminH = admin.cookie ? { Cookie: admin.cookie } : {}
const staffH = staff.cookie ? { Cookie: staff.cookie } : {}

if (!admin.ok) note('auth', 'admin login failed')

stats.apisHit++
const unauthOrders = await timedFetch('/api/orders?limit=1')
if (unauthOrders.res?.status !== 401) {
  note('security', `GET /api/orders without auth expected 401 got ${unauthOrders.res?.status}`)
}

stats.apisHit++
const authOrders = await timedFetch('/api/orders?limit=2', { headers: adminH })
if (!authOrders.res?.ok) note('api', `GET /api/orders auth ${authOrders.res?.status}`)

stats.apisHit++
const orderNumBlocked = await timedFetch('/api/orders?orderNumber=ABL-TEST', {
  headers: adminH,
})
if (orderNumBlocked.res?.status !== 400) {
  note('security', `orderNumber on GET /api/orders expected 400 got ${orderNumBlocked.res?.status}`)
}

stats.apisHit++
const transPost = await timedFetch('/api/translations', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ key: 't', locale: 'en', value: 'x' }),
})
if (transPost.res?.status !== 401 && transPost.res?.status !== 403) {
  note('security', `unauth translations POST expected 401/403 got ${transPost.res?.status}`)
}

stats.apisHit++
const staffCampaigns = await timedFetch('/api/admin/campaigns', { headers: staffH })
if (staffCampaigns.res?.status !== 403) {
  note('rbac', `staff GET campaigns expected 403 got ${staffCampaigns.res?.status}`)
}

stats.apisHit++
const staffSettlements = await timedFetch('/api/settlements', { headers: staffH })
if (staffSettlements.res?.status !== 403) {
  note('rbac', `staff GET settlements expected 403 got ${staffSettlements.res?.status}`)
}

const { res: productsRes } = await timedFetch('/api/products')
const products = productsRes?.ok ? (await productsRes.json()).products : []
const variant = products
  ?.flatMap((p) => p.variants || [])
  ?.find((v) => v.stock > 2)

if (variant?.id) {
  stats.apisHit++
  const badPhone = await timedFetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      phone: '123',
      customerName: 'Bad',
      items: [{ variantId: variant.id, quantity: 1 }],
      shippingAddress: { city: 'Ramallah', street: 'X' },
    }),
  })
  if (badPhone.res?.status !== 400) {
    note('validation', `invalid phone order expected 400 got ${badPhone.res?.status}`)
  }

  stats.apisHit++
  const [v1, v2] = await Promise.all([
    timedFetch('/api/cart/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [
          { variantId: variant.id, quantity: 1 },
          { variantId: variant.id, quantity: 1 },
        ],
      }),
    }),
    timedFetch('/api/cart/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: [{ variantId: variant.id, quantity: 2 }] }),
    }),
  ])
  if (!v1.res?.ok || !v2.res?.ok) note('cart', 'concurrent cart validate failed')
}

stats.apisHit++
const aiModels = await timedFetch('/api/admin/ai/models', { headers: adminH })
if (!aiModels.res?.ok) note('api', `ai/models ${aiModels.res?.status}`)
else {
  const body = await aiModels.res.json()
  if (!body?.service || body.service.available === undefined) {
    note('ai-health', 'ai/models missing service health block')
  }
}

stats.apisHit++
const settPost = await timedFetch('/api/settlements', {
  method: 'POST',
  headers: { ...adminH, 'Content-Type': 'application/json' },
  body: '{}',
})
// Real settlements API rejects empty body with 400 (no longer a 501 stub)
if (settPost.res?.status !== 400) {
  note('settlements', `POST empty body expected 400 got ${settPost.res?.status}`)
}

// --- Playwright UI ---
const locales = ['ar', 'en', 'he']
const extraCustomer = ['contact', 'privacy', 'terms', 'shipping', 'order-confirmation']
const categories = ['men', 'women', 'kids', 'shoes', 'accessories']

const customerPaths = (loc) => [
  `/${loc}`,
  `/${loc}/products`,
  `/${loc}/products/classic-white-tshirt`,
  `/${loc}/cart`,
  `/${loc}/checkout`,
  `/${loc}/order-tracking`,
  ...extraCustomer.map((s) => `/${loc}/${s}`),
  `/${loc}/outfit-builder`,
  `/${loc}/wishlist`,
  `/${loc}/search?q=shirt`,
  `/${loc}/returns`,
  ...categories.map((c) => `/${loc}/category/${c}`),
]

const adminPaths = (loc) => [
  `/${loc}/admin`,
  `/${loc}/admin/products`,
  `/${loc}/admin/orders`,
  `/${loc}/admin/marketing`,
  `/${loc}/admin/settings/permissions`,
  `/${loc}/admin/ai`,
  `/${loc}/admin/settlements`,
]

const browser = await chromium.launch({ headless: true })
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } })
await ctx.request.post(`${base}/api/auth/login`, {
  data: { email: SEED_ADMIN_EMAIL, password: getSeedAdminPassword() },
})
const page = await ctx.newPage()

async function checkInternalLinks(scope) {
  const hrefs = await scope.locator('a[href^="/"]').evaluateAll((els) =>
    [...new Set(els.map((a) => a.getAttribute('href')).filter(Boolean))],
  )
  for (const href of hrefs.slice(0, 40)) {
    if (href.includes('[')) continue
    stats.linksChecked++
    const r = await page.request.get(`${base}${href}`)
    if (r.status() >= 400) note('dead-link', `${href} HTTP ${r.status()}`)
  }
}

async function overlayProbe(path) {
  return page.evaluate(() => {
    const vw = window.innerWidth
    const vh = window.innerHeight
    const cx = vw / 2
    const cy = vh / 2
    const el = document.elementFromPoint(cx, cy)
    if (!el) return null
    const fixed = el.closest('[style*="fixed"], .fixed, [class*="fixed"]')
    if (!fixed) return null
    const r = fixed.getBoundingClientRect()
    if (r.width * r.height > vw * vh * 0.55) {
      const z = getComputedStyle(fixed).zIndex
      return { tag: fixed.tagName, z, area: Math.round((r.width * r.height) / (vw * vh) * 100) }
    }
    return null
  })
}

for (const loc of locales) {
  const wantDir = loc === 'en' ? 'ltr' : 'rtl'
  for (const p of customerPaths(loc)) {
    stats.routesOpened++
    const t0 = Date.now()
    const res = await page.goto(`${base}${p}`, { waitUntil: 'domcontentloaded', timeout: 60000 })
    const ms = Date.now() - t0
    if (ms > LOAD_MS) note('perf', `${p} load ${ms}ms`)
    if ((res?.status() ?? 0) >= 400) note('route', `${p} HTTP ${res?.status()}`)
    const dir = await page.locator('html').getAttribute('dir')
    if (dir !== wantDir) note('rtl', `${p} dir=${dir}`)

    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    await page.waitForTimeout(200)
    const scrollH = await page.evaluate(() => document.documentElement.scrollHeight)
    if (scrollH < 200 && !p.includes('cart')) note('scroll', `${p} suspiciously short page`)

    const overlay = await overlayProbe(p)
    if (overlay) note('overlay', `${p} fixed overlay ~${overlay.area}% z=${overlay.z}`)

    if (p === `/${loc}`) {
      await checkInternalLinks(page.locator('header, footer, nav').first())
    }
  }
}

for (const loc of locales) {
  for (const p of adminPaths(loc)) {
    stats.routesOpened++
    const res = await page.goto(`${base}${p}`, { waitUntil: 'domcontentloaded', timeout: 60000 })
    if ((res?.status() ?? 0) >= 400) note('admin-route', p)
    if (page.url().includes('/login')) note('admin-auth', `${p} redirected login`)

    const safeButtons = page.locator(
      'button[type="button"]:not(:has-text("Delete")):not(:has-text("Remove"))',
    )
    const count = await safeButtons.count()
    for (let i = 0; i < Math.min(count, 5); i++) {
      const btn = safeButtons.nth(i)
      if (!(await btn.isVisible())) continue
      const label = (await btn.innerText().catch(() => '')).slice(0, 40)
      if (/logout|sign out|delete|remove|print/i.test(label)) continue
      stats.buttonsClicked++
      try {
        await btn.click({ timeout: 3000 })
        await page.waitForTimeout(300)
      } catch (e) {
        note('button', `${p} button "${label}" click failed: ${e.message}`)
      }
    }
  }
}

// Staff UI: settlements should show access denied
const staffCtx = await browser.newContext()
await staffCtx.request.post(`${base}/api/auth/login`, {
  data: { email: SEED_STAFF_EMAIL, password: getSeedStaffPassword() },
})
const staffPage = await staffCtx.newPage()
await staffPage.goto(`${base}/en/admin/settlements`, { waitUntil: 'domcontentloaded' })
const staffBody = await staffPage.locator('body').innerText()
if (!/denied|forbidden|access|אין|ممنوع|403/i.test(staffBody)) {
  note('rbac-ui', 'staff settlements page should show access denied')
}

await browser.close()

console.log(
  JSON.stringify(
    {
      stats,
      issueCount: issues.length,
      issues,
      documentedStubs: [
        'image search coming soon in SmartSearch',
        'TikTok publish unsupported (Meta only)',
        'customer account address book / order history UI',
        'invoice PDF not verified',
      ],
    },
    null,
    2,
  ),
)
process.exit(issues.length ? 1 : 0)