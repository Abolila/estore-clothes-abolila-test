/**
 * Prompt 4 — bounded click pass on key screens.
 * Asserts: no hard console/page errors; no same-origin 5xx.
 * Dead href="#" is flagged. Does not deep-crawl the whole site.
 */
import { chromium } from 'playwright'
import {
  getSeedAdminPassword,
  SEED_ADMIN_EMAIL,
} from './seed-admin-password.mjs'

const base = process.env.BASE_URL || 'http://localhost:3000'
const issues = []
const stats = { screens: 0, clicks: 0, links: 0 }

function note(path, msg) {
  issues.push({ path, msg })
}

const storeScreens = (loc) => [
  `/${loc}`,
  `/${loc}/products`,
  `/${loc}/cart`,
  `/${loc}/checkout`,
  `/${loc}/lookbook`,
  `/${loc}/wishlist`,
  `/${loc}/returns`,
  `/${loc}/category/men`,
]

const adminScreens = [
  '/en/admin',
  '/en/admin/orders',
  '/en/admin/products',
  '/en/admin/inventory',
  '/en/admin/customers',
  '/en/admin/reports',
  '/en/admin/returns',
  '/en/admin/media',
  '/en/admin/settlements',
  '/en/admin/settings/delivery-companies',
]

const browser = await chromium.launch({ headless: true })
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
const page = await context.newPage()
page.setDefaultTimeout(4000)

const consoleErrors = []
page.on('pageerror', (err) => consoleErrors.push(err.message))
page.on('console', (msg) => {
  if (msg.type() === 'error') consoleErrors.push(msg.text())
})

async function visitAndClick(path, { maxClicks = 6 } = {}) {
  stats.screens++
  consoleErrors.length = 0
  const failedReqs = []
  const onResp = (res) => {
    const url = res.url()
    if (!url.startsWith(base)) return
    const status = res.status()
    if (status >= 500) failedReqs.push(`${status} ${url.replace(base, '')}`)
  }
  page.on('response', onResp)

  try {
    let res = null
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        res = await page.goto(`${base}${path}`, {
          waitUntil: 'domcontentloaded',
          timeout: 25000,
        })
        break
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        if (attempt === 0 && /ERR_ABORTED|interrupted/i.test(msg)) {
          await page.waitForTimeout(300)
          continue
        }
        throw err
      }
    }
    if ((res?.status() ?? 0) >= 500) note(path, `HTTP ${res.status()}`)
  } catch (err) {
    note(path, `navigation: ${err instanceof Error ? err.message : String(err)}`)
    page.off('response', onResp)
    return
  }

  // Flag dead hash links (storefront)
  if (!path.includes('/admin')) {
    const dead = await page.locator('a[href="#"]').count()
    if (dead > 0) note(path, `dead href=# count=${dead}`)
  }

  const buttons = page.locator('button:visible')
  const count = Math.min(await buttons.count(), maxClicks)
  for (let i = 0; i < count; i++) {
    const btn = buttons.nth(i)
    try {
      if (await btn.isDisabled()) continue
      await Promise.race([
        btn.click({ timeout: 1200, noWaitAfter: true }),
        new Promise((r) => setTimeout(r, 1500)),
      ])
      stats.clicks++
      await page.keyboard.press('Escape').catch(() => {})
    } catch {
      /* non-fatal */
    }
  }

  const links = page.locator('a[href^="/"]:visible')
  const linkCount = Math.min(await links.count(), 6)
  for (let i = 0; i < linkCount; i++) {
    const href = await links.nth(i).getAttribute('href')
    if (!href || href === '#') {
      note(path, `dead href ${href}`)
      continue
    }
    stats.links++
  }

  page.off('response', onResp)

  const noise = (msg) =>
    /favicon|hydration|Download the React DevTools|MISSING_MESSAGE|net::ERR/i.test(
      msg,
    )
  const realConsole = consoleErrors.filter((m) => !noise(m))
  if (realConsole.length) {
    note(path, `console: ${realConsole[0].slice(0, 160)}`)
  }
  if (failedReqs.length) {
    note(path, `bad response: ${failedReqs[0]}`)
  }
}

for (const loc of ['ar', 'en', 'he']) {
  for (const path of storeScreens(loc)) {
    await visitAndClick(path)
  }
}

const login = await page.request.post(`${base}/api/auth/login`, {
  data: { email: SEED_ADMIN_EMAIL, password: getSeedAdminPassword() },
  timeout: 15000,
})
if (!login.ok()) {
  note('/en/admin/login', `login HTTP ${login.status()}`)
} else {
  for (const path of adminScreens) {
    await visitAndClick(path, { maxClicks: 4 })
  }
}

await browser.close()

console.log(
  JSON.stringify(
    {
      ok: issues.length === 0,
      stats,
      issueCount: issues.length,
      issues: issues.slice(0, 50),
      truncated: issues.length > 50,
    },
    null,
    2,
  ),
)
process.exit(issues.length ? 1 : 0)
