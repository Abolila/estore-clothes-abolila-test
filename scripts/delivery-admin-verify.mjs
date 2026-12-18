import { chromium } from 'playwright'
import { mkdir, copyFile } from 'fs/promises'
import path from 'path'
import {
  getSeedAdminPassword,
  getSeedStaffPassword,
  SEED_ADMIN_EMAIL,
  SEED_STAFF_EMAIL,
} from './seed-admin-password.mjs'

const MEDIA = '/cursor/stores/bc-c3d04a9b-f489-4234-b493-5a41771f8544/media'
const ART = '/opt/cursor/artifacts'
const base = 'http://localhost:3000'

await mkdir(MEDIA, { recursive: true })
await mkdir(ART, { recursive: true })

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })

async function shot(name) {
  const art = path.join(ART, `${name}.png`)
  const media = path.join(MEDIA, `${name}.png`)
  await page.screenshot({ path: art, fullPage: true })
  await copyFile(art, media)
  return { art, media }
}

await page.goto(`${base}/en/admin/login`)
await page.fill('input[type="email"]', SEED_ADMIN_EMAIL)
await page.fill('input[type="password"]', getSeedAdminPassword())
await page.click('button[type="submit"]')
await page.waitForURL(/\/en\/admin(?!\/login)/, { timeout: 15000 })
await page.waitForLoadState('networkidle')

for (const [pathSuffix, sel, name] of [
  ['/en/admin/preparation', 'Preparation', 'admin-preparation'],
  ['/en/admin/delivery', 'Delivery', 'admin-delivery'],
  ['/en/admin/settlements', 'Settlements', 'admin-settlements'],
  [
    '/en/admin/settings/delivery-companies',
    'Delivery companies',
    'admin-delivery-companies',
  ],
]) {
  await page.goto(`${base}${pathSuffix}`, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector(`text=${sel}`, { timeout: 15000 })
  await shot(name)
}

await browser.close()
console.log(JSON.stringify({ ok: true }, null, 2))