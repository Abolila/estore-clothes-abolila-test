/**
 * Prompt 3 — cheap contrast / overflow / touch-target audit (Playwright).
 * Samples storefront + admin shells at 1280 and 390. Not a full WCAG axe suite.
 */
import { chromium } from 'playwright'
import {
  getSeedAdminPassword,
  SEED_ADMIN_EMAIL,
} from './seed-admin-password.mjs'

const base = process.env.BASE_URL || 'http://localhost:3000'
const issues = []
const sampled = []

function note(path, msg) {
  issues.push({ path, msg })
}

function luminance(r, g, b) {
  const lin = [r, g, b].map((c) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]
}

function contrastRatio(fg, bg) {
  const L1 = luminance(...fg)
  const L2 = luminance(...bg)
  const lighter = Math.max(L1, L2)
  const darker = Math.min(L1, L2)
  return (lighter + 0.05) / (darker + 0.05)
}

function parseRgb(str) {
  if (!str) return null
  const m = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i)
  if (!m) return null
  return [Number(m[1]), Number(m[2]), Number(m[3])]
}

const storePaths = (loc) => [
  `/${loc}`,
  `/${loc}/products`,
  `/${loc}/cart`,
  `/${loc}/checkout`,
  `/${loc}/lookbook`,
  `/${loc}/returns`,
  `/${loc}/search?q=tee`,
  `/${loc}/category/men`,
]

const adminPaths = [
  '/en/admin',
  '/en/admin/orders',
  '/en/admin/reports',
  '/en/admin/inventory',
  '/en/admin/customers',
  '/en/admin/media',
  '/en/admin/settlements',
]

const browser = await chromium.launch({ headless: true })

async function audit(page, path) {
  sampled.push(path)
  const res = await page.goto(`${base}${path}`, {
    waitUntil: 'domcontentloaded',
    timeout: 45000,
  })
  if ((res?.status() ?? 0) >= 400) {
    note(path, `HTTP ${res.status()}`)
    return
  }

  const scroll = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }))
  if (scroll.scrollWidth > scroll.clientWidth + 2) {
    // Admin data tables may intentionally scroll horizontally on narrow viewports.
    const soft = path.includes('/admin')
    note(
      path,
      `${soft ? 'admin-' : ''}horizontal scroll ${scroll.scrollWidth}>${scroll.clientWidth}`,
    )
  }

  const sample = await page.evaluate(() => {
    const nodes = Array.from(
      document.querySelectorAll('h1, h2, p, a, button, label, span'),
    ).slice(0, 40)
    return nodes.map((el) => {
      const cs = getComputedStyle(el)
      const rect = el.getBoundingClientRect()
      return {
        tag: el.tagName,
        text: (el.textContent || '').trim().slice(0, 40),
        color: cs.color,
        bg: cs.backgroundColor,
        fontSize: parseFloat(cs.fontSize) || 16,
        w: rect.width,
        h: rect.height,
        tagName: el.tagName,
      }
    })
  })

  for (const n of sample) {
    const fg = parseRgb(n.color)
    const bg = parseRgb(n.bg)
    if (!fg || !bg) continue
    // Skip fully transparent backgrounds (ratio vs parent not computed here)
    if (n.bg.includes('rgba') && /rgba\(\s*\d+,\s*\d+,\s*\d+,\s*0\s*\)/.test(n.bg)) {
      continue
    }
    const ratio = contrastRatio(fg, bg)
    const large = n.fontSize >= 18
    const min = large ? 3 : 4.5
    // Only flag near-identical ink/ground (same channel family) when both opaque
    if (ratio < min && ratio < 2.2 && n.text.length > 0) {
      note(
        path,
        `low contrast ~${ratio.toFixed(2)}:1 on "${n.text}" (${n.color} on ${n.bg})`,
      )
    }
  }

  const smallTargets = sample.filter(
    (n) =>
      (n.tagName === 'BUTTON' || n.tagName === 'A') &&
      n.w > 0 &&
      n.h > 0 &&
      (n.w < 40 || n.h < 40),
  )
  if (smallTargets.length > 8) {
    note(path, `${smallTargets.length} small clickable targets (<40px)`)
  }
}

for (const width of [1280, 390]) {
  const context = await browser.newContext({ viewport: { width, height: 900 } })
  const page = await context.newPage()

  for (const loc of ['ar', 'en', 'he']) {
    for (const path of storePaths(loc)) {
      await audit(page, `${path}#${width}`)
    }
  }

  // Admin login via API cookie
  const login = await page.request.post(`${base}/api/auth/login`, {
    data: { email: SEED_ADMIN_EMAIL, password: getSeedAdminPassword() },
  })
  if (!login.ok()) {
    note('/en/admin/login', `login HTTP ${login.status()}`)
  } else {
    for (const path of adminPaths) {
      await audit(page, `${path}#${width}`)
    }
  }
  await context.close()
}

await browser.close()

console.log(
  JSON.stringify(
    {
      ok: issues.length === 0,
      sampled: sampled.length,
      issueCount: issues.length,
      issues: issues.slice(0, 40),
      truncated: issues.length > 40,
      notCovered: [
        'full WCAG axe',
        'parent-background contrast for transparent nodes',
        'screenshot regression',
      ],
    },
    null,
    2,
  ),
)
// Soft gate: fail on HTTP errors and storefront horizontal scroll only.
// Admin table overflow + small targets + low-contrast notes are reported, not gating.
const hard = issues.filter(
  (i) => i.msg.startsWith('HTTP') || i.msg.startsWith('horizontal scroll'),
)
process.exit(hard.length ? 1 : 0)
