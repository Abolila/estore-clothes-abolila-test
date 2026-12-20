/**
 * Extended screen pass: every customer + admin route in ar/en/he (RTL/LTR).
 * Run with pnpm start on :3000 and playwright chromium installed.
 */
import { chromium } from 'playwright'
import {
  getSeedAdminPassword,
  getSeedStaffPassword,
  SEED_ADMIN_EMAIL,
  SEED_STAFF_EMAIL,
} from './seed-admin-password.mjs'

const base = process.env.BASE_URL || 'http://localhost:3000'
const locales = ['ar', 'en', 'he']
const categories = ['men', 'women', 'kids', 'shoes', 'accessories']

const customerPaths = (loc) => [
  `/${loc}`,
  `/${loc}/products`,
  `/${loc}/products/demo-men-tshirt-001`,
  `/${loc}/products/demo-men-trousers-017`,
  `/${loc}/cart`,
  `/${loc}/checkout`,
  `/${loc}/order-tracking`,
  `/${loc}/outfit-builder`,
  `/${loc}/wishlist`,
  `/${loc}/search`,
  `/${loc}/search?q=shirt`,
  `/${loc}/search?photo=1`,
  `/${loc}/returns`,
  `/${loc}/contact`,
  `/${loc}/privacy`,
  `/${loc}/terms`,
  `/${loc}/shipping`,
  `/${loc}/order-confirmation`,
  ...categories.map((c) => `/${loc}/category/${c}`),
]

const adminPaths = (loc) => [
  `/${loc}/admin`,
  `/${loc}/admin/products`,
  `/${loc}/admin/products/new`,
  `/${loc}/admin/orders`,
  `/${loc}/admin/delivery`,
  `/${loc}/admin/preparation`,
  `/${loc}/admin/settlements`,
  `/${loc}/admin/customers`,
  `/${loc}/admin/inventory`,
  `/${loc}/admin/marketing`,
  `/${loc}/admin/reports`,
  `/${loc}/admin/settings`,
  `/${loc}/admin/settings/translations`,
  `/${loc}/admin/settings/permissions`,
  `/${loc}/admin/settings/delivery-companies`,
  `/${loc}/admin/ai`,
  `/${loc}/admin/stock-alerts`,
  `/${loc}/admin/attribute-templates`,
  `/${loc}/admin/product-attributes`,
  `/${loc}/admin/translations`,
]

const issues = []
const opened = []

function note(path, msg) {
  issues.push({ path, msg })
}

async function adminLogin(page) {
  const loginRes = await page.request.post(`${base}/api/auth/login`, {
    data: { email: SEED_ADMIN_EMAIL, password: getSeedAdminPassword() },
  })
  if (!loginRes.ok()) note('/api/auth/login', `HTTP ${loginRes.status()}`)
}

const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })

await adminLogin(page)

for (const loc of locales) {
  const wantDir = loc === 'en' ? 'ltr' : 'rtl'
  for (const p of customerPaths(loc)) {
    opened.push(p)
    const res = await page.goto(`${base}${p}`, { waitUntil: 'domcontentloaded', timeout: 60000 })
    const status = res?.status() ?? 0
    if (status >= 400) note(p, `HTTP ${status}`)
    // Prefer documentElement — Playwright locator('html') can match Next error overlays.
    await page
      .waitForFunction(
        (want) =>
          document.documentElement.id !== '__next_error__' &&
          document.documentElement.getAttribute('dir') === want,
        wantDir,
        { timeout: 8000 },
      )
      .catch(() => {})
    const dir = await page.evaluate(() => document.documentElement.getAttribute('dir'))
    const errOverlay = await page.evaluate(() => document.documentElement.id === '__next_error__')
    if (errOverlay) note(p, 'Next.js error overlay (__next_error__)')
    if (dir !== wantDir) note(p, `dir=${dir} expected ${wantDir}`)
    const body = await page.locator('body').innerText()
    if (/AB-XYZ\d{3}/.test(body)) note(p, 'static demo order id AB-XYZ visible')
    if (p === `/${loc}` && !/AboLila|أبوليلى|אבוליילי/i.test(body)) {
      note(p, 'brand name not visible on home')
    }
  }
}

for (const loc of locales) {
  for (const p of adminPaths(loc)) {
    opened.push(p)
    const res = await page.goto(`${base}${p}`, { waitUntil: 'domcontentloaded', timeout: 60000 })
    if ((res?.status() ?? 0) >= 400) note(p, `HTTP ${res?.status()}`)
    if (page.url().includes('/login')) note(p, 'redirected to login')
    const body = await page.locator('body').innerText()
    if (/AB-XYZ\d{3}/.test(body)) note(p, 'static demo order id AB-XYZ visible')
    if (/Product Name 1/.test(body)) note(p, 'static dashboard product placeholder')
  }
}

// Admin login UI: wrong password
for (const loc of locales) {
  const p = `/${loc}/admin/login`
  opened.push(`${p}#bad-password`)
  await page.goto(`${base}${p}`, { waitUntil: 'domcontentloaded' })
  await page.locator('input[type="email"], input[name="email"]').first().fill('admin@abolila-store.com')
  await page.locator('input[type="password"]').first().fill('definitely-wrong-password')
  await page.locator('button[type="submit"]').first().click()
  await page.waitForTimeout(800)
  const body = await page.locator('body').innerText()
  if (!/invalid|incorrect|خطأ|שגוי/i.test(body)) {
    note(p, 'no visible error after wrong password')
  }
}

await adminLogin(page)

const ordersRes = await page.request.get(`${base}/api/orders?limit=1`)
if (ordersRes.ok()) {
  const data = await ordersRes.json()
  const order = data.orders?.[0]
  if (order?.id) {
    for (const suffix of [
      `/en/admin/orders/${order.id}`,
      `/en/admin/orders/${order.id}/print`,
      `/en/admin/orders/${order.id}/print?doc=receipt`,
      `/en/admin/orders/${order.id}/print?doc=label`,
      `/ar/admin/orders/${order.id}/print?doc=receipt`,
    ]) {
      opened.push(suffix)
      const res = await page.goto(`${base}${suffix}`, { waitUntil: 'domcontentloaded' })
      if ((res?.status() ?? 0) >= 400) note(suffix, `HTTP ${res?.status()}`)
    }
    const manifest = `/en/admin/delivery/manifest/print?ids=${order.id}`
    opened.push(manifest)
    const mRes = await page.goto(`${base}${manifest}`, { waitUntil: 'domcontentloaded' })
    if ((mRes?.status() ?? 0) >= 400) note(manifest, `HTTP ${mRes?.status()}`)
  }
}

await browser.close()
console.log(JSON.stringify({ opened: opened.length, issues, issueCount: issues.length }, null, 2))
process.exit(issues.length ? 1 : 0)