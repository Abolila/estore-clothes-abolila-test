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
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })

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

await page.goto(`${base}/en/admin/settings/permissions`, { waitUntil: 'domcontentloaded' })
await page.waitForSelector('text=Permissions matrix')
const perms = await shot('admin-permissions-matrix')

await page.goto(`${base}/en/admin/ai`)
await page.waitForSelector('text=Local AI models')
const ai = await shot('admin-ai-models-offline')

const productsRes = await page.request.get(`${base}/api/products`, { failOnStatusCode: false })
const productsJson = await productsRes.json()
const productId = productsJson.products?.[0]?.id
if (!productId) throw new Error('No products for screenshot test')
await page.goto(`${base}/en/admin/products/${productId}`)
await page.waitForSelector('text=AI image variations', { timeout: 15000 })
const prod = await shot('admin-product-image-variations')

await page.goto(`${base}/en/admin/login`)
await page.fill('input[type="email"]', SEED_STAFF_EMAIL)
await page.fill('input[type="password"]', getSeedStaffPassword())
await page.click('button[type="submit"]')
await page.waitForURL(/\/en\/admin(?!\/login)/, { timeout: 15000 })
const staffNav = await shot('staff-limited-sidebar')

await page.goto(`${base}/en/admin/reports`, { waitUntil: 'domcontentloaded' })
await page.waitForSelector('text=Access denied', { timeout: 15000 })
const denied = await shot('staff-reports-access-denied')

await browser.close()

console.log(JSON.stringify({ perms, ai, prod, staffNav, denied }, null, 2))