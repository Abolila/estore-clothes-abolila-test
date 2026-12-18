import { chromium } from 'playwright'

const base = process.env.BASE_URL || 'http://localhost:3000'
const locales = ['ar', 'en', 'he']
const extraPaths = [
  '/wishlist',
  '/search?q=shirt',
  '/category/men',
  '/returns',
  '/ar/admin/marketing',
  '/he/admin/marketing',
]

const issues = []
const opened = []

function note(path, msg) {
  issues.push({ path, msg })
}

async function adminLogin(page) {
  const loginRes = await page.request.post(`${base}/api/auth/login`, {
    data: { email: 'admin@abolila-store.com', password: 'admin123456' },
  })
  if (!loginRes.ok()) note('/api/auth/login', `HTTP ${loginRes.status()}`)
}

const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })

await adminLogin(page)

for (const loc of locales) {
  for (const p of [
    `/${loc}`,
    `/${loc}/products`,
    `/${loc}/outfit-builder`,
    `/${loc}/wishlist`,
    `/${loc}/search`,
    `/${loc}/order-tracking`,
    `/${loc}/cart`,
    `/${loc}/checkout`,
  ]) {
    opened.push(p)
    const res = await page.goto(`${base}${p}`, { waitUntil: 'domcontentloaded', timeout: 45000 })
    const status = res?.status() ?? 0
    if (status >= 400) note(p, `HTTP ${status}`)
    const dir = await page.locator('html').getAttribute('dir')
    const want = loc === 'en' ? 'ltr' : 'rtl'
    if (dir !== want) note(p, `dir=${dir} expected ${want}`)
  }
}

const adminEn = [
  '/en/admin',
  '/en/admin/products',
  '/en/admin/orders',
  '/en/admin/delivery',
  '/en/admin/preparation',
  '/en/admin/settlements',
  '/en/admin/settings/translations',
  '/en/admin/marketing',
]
for (const p of adminEn) {
  opened.push(p)
  const res = await page.goto(`${base}${p}`, { waitUntil: 'domcontentloaded' })
  if ((res?.status() ?? 0) >= 400) note(p, `HTTP ${res?.status()}`)
  if (page.url().includes('/login')) note(p, 'redirected to login')
}

for (const p of extraPaths) {
  opened.push(p)
  const res = await page.goto(`${base}${p}`, { waitUntil: 'domcontentloaded' })
  if ((res?.status() ?? 0) >= 400) note(p, `HTTP ${res?.status()}`)
}

await browser.close()
console.log(JSON.stringify({ opened: opened.length, issues, issueCount: issues.length }, null, 2))
process.exit(issues.length ? 1 : 0)