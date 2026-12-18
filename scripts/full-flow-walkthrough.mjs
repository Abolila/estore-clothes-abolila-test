/**
 * Headless walkthrough of store + admin routes. Run: node scripts/full-flow-walkthrough.mjs
 * Requires: npx playwright, pnpm dev on :3000
 */
import { chromium } from 'playwright'

const base = process.env.BASE_URL || 'http://localhost:3000'
const locales = ['ar', 'en', 'he']
const issues = []
const opened = []

function note(path, msg) {
  issues.push({ path, msg })
}

async function checkPage(page, path, expectations = {}) {
  opened.push(path)
  const res = await page.goto(`${base}${path}`, {
    waitUntil: 'domcontentloaded',
    timeout: 30000,
  })
  const status = res?.status() ?? 0
  if (status >= 400) note(path, `HTTP ${status}`)
  if (expectations.dir) {
    const dir = await page.locator('html').getAttribute('dir')
    if (dir !== expectations.dir) note(path, `expected dir=${expectations.dir}, got ${dir}`)
  }
  if (expectations.text) {
    const body = await page.locator('body').innerText()
    if (!body.includes(expectations.text)) {
      note(path, `missing text: ${expectations.text}`)
    }
  }
  const title = await page.title()
  if (title.includes('404')) note(path, '404 title')
  return status
}

async function adminLogin(page, locale = 'en') {
  await page.goto(`${base}/${locale}/admin/login`, { waitUntil: 'domcontentloaded' })
  opened.push(`/${locale}/admin/login`)
  const loginRes = await page.request.post(`${base}/api/auth/login`, {
    data: { email: 'admin@abolila-store.com', password: 'admin123456' },
  })
  if (!loginRes.ok()) {
    note(`/${locale}/admin/login`, `API login HTTP ${loginRes.status()}`)
    return
  }
  await page.goto(`${base}/${locale}/admin`, { waitUntil: 'domcontentloaded' })
  if (page.url().includes('/login')) {
    note(`/${locale}/admin/login`, 'session cookie missing after API login')
  }
}

const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })

for (const loc of locales) {
  const dir = loc === 'en' ? 'ltr' : 'rtl'
  await checkPage(page, `/${loc}`, { dir })
  await checkPage(page, `/${loc}/products`, { dir })
  await checkPage(page, `/${loc}/cart`, { dir })
  await checkPage(page, `/${loc}/checkout`, { dir })
  await checkPage(page, `/${loc}/order-tracking`, { dir })
  await checkPage(page, `/${loc}/outfit-builder`, { dir })
}

for (const loc of ['ar', 'en', 'he']) {
  await page.goto(`${base}/${loc}/products`, { waitUntil: 'networkidle', timeout: 60000 })
  opened.push(`/${loc}/products#browse`)
  const productLink = page.locator(`a[href*="/${loc}/products/"]`).first()
  if (await productLink.count()) {
    await productLink.click()
    await page.waitForLoadState('domcontentloaded')
    const addBtn = page.getByRole('button', { name: /أضف|Add to cart|הוסף/i })
    if (await addBtn.count()) {
      await addBtn.first().click()
      opened.push(`/${loc}/products/*#add-to-cart`)
    }
    await page.goto(`${base}/${loc}/cart`, { waitUntil: 'domcontentloaded' })
    opened.push(`/${loc}/cart#after-add`)
    const checkoutBtn = page.getByRole('link', { name: /checkout|الدفع|תשלום|إتمام/i })
    if (await checkoutBtn.count()) await checkoutBtn.first().click()
    else {
      const btn = page.locator('a[href*="/checkout"]').first()
      if (await btn.count()) await btn.click()
    }
    opened.push(`/${loc}/checkout#nav`)
    const body = await page.locator('body').innerText()
    if (/visa|credit card|stripe|paypal/i.test(body)) {
      note(`/${loc}/checkout`, 'non-COD payment mentioned')
    }
    if (!/COD|cash on delivery|الدفع عند|מזומן|استلام|Banknote/i.test(body)) {
      note(`/${loc}/checkout`, 'COD wording not obvious')
    }
  } else {
    note(`/${loc}/products`, 'no product links — empty catalog')
  }
}

await adminLogin(page, 'en')
const adminPaths = [
  '/en/admin',
  '/en/admin/products',
  '/en/admin/products/new',
  '/en/admin/orders',
  '/en/admin/delivery',
  '/en/admin/preparation',
  '/en/admin/settlements',
  '/en/admin/customers',
  '/en/admin/inventory',
  '/en/admin/marketing',
  '/en/admin/reports',
  '/en/admin/settings',
  '/en/admin/settings/translations',
  '/en/admin/settings/permissions',
  '/en/admin/settings/delivery-companies',
  '/en/admin/ai',
]

for (const p of adminPaths) {
  await checkPage(page, p)
}

const ordersRes = await page.request.get(`${base}/api/orders?limit=1`)
if (ordersRes.ok()) {
  const data = await ordersRes.json()
  const orderId = data.orders?.[0]?.id
  if (orderId) {
    await checkPage(page, `/en/admin/orders/${orderId}`)
    await checkPage(page, `/en/admin/orders/${orderId}/print`)
  }
}

// Manifest print requires order ids query param

await browser.close()

console.log(
  JSON.stringify(
    {
      opened: opened.length,
      paths: opened,
      issueCount: issues.length,
      issues,
    },
    null,
    2,
  ),
)
process.exit(issues.length ? 1 : 0)