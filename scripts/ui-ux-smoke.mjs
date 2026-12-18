/**
 * UI/UX smoke: monochrome tokens, brand, cheap contrast — not pixel regression.
 * Run with pnpm start on :3000 and playwright chromium.
 */
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'

const base = process.env.BASE_URL || process.env.TEST_BASE_URL || 'http://127.0.0.1:3000'
const failures = []

function fail(msg) {
  failures.push(msg)
}

function parseRgb(cssColor) {
  const m = cssColor.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/)
  if (!m) return null
  return [Number(m[1]), Number(m[2]), Number(m[3])]
}

function relLuminance([r, g, b]) {
  const s = [r, g, b].map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * s[0] + 0.7152 * s[1] + 0.0722 * s[2]
}

function contrastRatio(fg, bg) {
  const l1 = relLuminance(fg)
  const l2 = relLuminance(bg)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return (lighter + 0.05) / (darker + 0.05)
}

function staticTokenChecks() {
  const css = readFileSync('src/app/globals.css', 'utf8')
  if (!/--background:\s*#(?:fff|ffffff)\b/i.test(css)) {
    fail('static: globals.css --background should be white (#ffffff)')
  }
  if (!/--foreground:\s*#0a0a0a/i.test(css)) {
    fail('static: globals.css --foreground should be near-black (#0a0a0a)')
  }
  const bannedInTokens = /purple|violet|indigo|fuchsia|cream|#[fF][eE][dD]|#[eE][eE]bb/i
  if (bannedInTokens.test(css)) {
    fail('static: globals.css contains non-monochrome palette tokens')
  }
}

staticTokenChecks()

const storePaths = ['/ar', '/en', '/he', '/ar/products', '/ar/checkout', '/en/cart']

const consoleProblems = []

function isIgnoredConsole(text) {
  return (
    /favicon\.ico/i.test(text) ||
    /Failed to load resource.*404/i.test(text) ||
    /fonts\.gstatic\.com/i.test(text)
  )
}

const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })

page.on('console', (msg) => {
  if (msg.type() !== 'error') return
  const text = msg.text()
  if (isIgnoredConsole(text)) return
  consoleProblems.push(`console.error: ${text.slice(0, 200)}`)
})

page.on('pageerror', (err) => {
  consoleProblems.push(`pageerror: ${String(err).slice(0, 200)}`)
})

for (const p of storePaths) {
  const res = await page.goto(`${base}${p}`, { waitUntil: 'domcontentloaded', timeout: 60000 })
  if ((res?.status() ?? 0) >= 400) fail(`route: ${p} HTTP ${res?.status()}`)

  const bodyText = await page.locator('body').innerText()
  if (p.match(/^\/(ar|en|he)$/)) {
    if (!/AboLila|أبوليلى|אבוליילי/i.test(bodyText)) {
      fail(`brand: home ${p} missing AboLila / أبوليلى / אבוליילי`)
    }
  }

  const tokenSample = await page.evaluate(() => {
    const root = getComputedStyle(document.documentElement)
    const body = getComputedStyle(document.body)
    return {
      background: root.getPropertyValue('--background').trim() || body.backgroundColor,
      foreground: root.getPropertyValue('--foreground').trim() || body.color,
    }
  })
  if (!/^#?(?:fff|ffffff)\b/i.test(tokenSample.background) && !/255,\s*255,\s*255/.test(tokenSample.background)) {
    if (!p.includes('checkout')) {
      fail(`tokens: ${p} background not white-ish (${tokenSample.background})`)
    }
  }

  const forbiddenClasses = await page.evaluate(() => {
    const bad = []
    for (const el of document.querySelectorAll('[class]')) {
      const c = el.className
      if (typeof c !== 'string') continue
      if (/\b(purple|violet|indigo|fuchsia|cream)-/i.test(c)) bad.push(c.split(/\s+/).find((x) => /purple|violet|indigo|fuchsia|cream/i.test(x)))
    }
    return [...new Set(bad)].slice(0, 5)
  })
  if (forbiddenClasses.length) {
    fail(`palette: ${p} uses AI-default color classes: ${forbiddenClasses.join(', ')}`)
  }

  const contrast = await page.evaluate(() => {
    const body = document.body
    const bodyFg = getComputedStyle(body).color
    const bodyBg = getComputedStyle(body).backgroundColor

    const isSolidBg = (bg) => {
      if (!bg || bg === 'transparent' || bg === 'rgba(0, 0, 0, 0)') return false
      const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([0-9.]+))?/)
      if (!m) return true
      const a = m[4] === undefined ? 1 : Number(m[4])
      return a >= 0.9
    }

    // Prefer solid primary CTAs; skip transparent header icon/ghost buttons.
    const hasToken = (el, token) =>
      String(el.className)
        .split(/\s+/)
        .includes(token)
    const candidates = [
      ...[...document.querySelectorAll('main a, main button')].filter(
        (el) => hasToken(el, 'bg-black') || hasToken(el, 'bg-white') || el.getAttribute('type') === 'submit',
      ),
      ...document.querySelectorAll('main button, main a'),
    ]
    const btn = candidates.find((el) => isSolidBg(getComputedStyle(el).backgroundColor))

    if (btn) {
      const fg = getComputedStyle(btn).color
      const bg = getComputedStyle(btn).backgroundColor
      return { bodyFg, bodyBg, btnFg: fg, btnBg: bg }
    }
    return { bodyFg, bodyBg, btnFg: null, btnBg: null }
  })

  const bodyFg = parseRgb(contrast.bodyFg)
  const bodyBg = parseRgb(contrast.bodyBg)
  if (bodyFg && bodyBg) {
    const ratio = contrastRatio(bodyFg, bodyBg)
    if (ratio < 4.5) fail(`contrast: ${p} body text ratio ${ratio.toFixed(2)} < 4.5`)
  }
  if (contrast.btnFg && contrast.btnBg) {
    const fg = parseRgb(contrast.btnFg)
    const bg = parseRgb(contrast.btnBg)
    if (fg && bg) {
      const ratio = contrastRatio(fg, bg)
      if (ratio < 3) fail(`contrast: ${p} primary control ratio ${ratio.toFixed(2)} < 3`)
    }
  }

  const invalidTheme = await page.evaluate(() => {
    const bad = []
    const probes = [
      ['body', document.body],
      ['html', document.documentElement],
    ]
    for (const [name, el] of probes) {
      if (!el) continue
      const bg = getComputedStyle(el).backgroundColor
      if (bg === 'rgba(0, 0, 0, 0)' && name === 'body') continue
      if (/invalid/i.test(bg)) bad.push(`${name} background invalid`)
    }
    const sample = [...document.querySelectorAll('[class]')].find((el) => {
      const tokens = String(el.className).split(/\s+/).filter(Boolean)
      // Exact utility tokens only — ignore hover:bg-black / ring-black / bg-black/40.
      return tokens.some((t) => t === 'bg-black' || t === 'bg-primary')
    })
    if (sample) {
      const bg = getComputedStyle(sample).backgroundColor
      if (bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent') {
        bad.push('primary CTA computed background missing')
      }
    }
    return bad
  })
  for (const b of invalidTheme) fail(`theme-css: ${p} ${b}`)
}

await browser.close()

for (const c of consoleProblems.slice(0, 5)) fail(c)

if (failures.length) {
  console.error('ui-ux-smoke FAIL:', failures)
  process.exit(1)
}

console.log(
  JSON.stringify({
    ok: true,
    script: 'ui-ux-smoke',
    covered: [
      'globals.css monochrome tokens (white bg, near-black fg)',
      'storefront pages free of purple/violet/indigo/fuchsia/cream Tailwind classes',
      'brand on home ar/en/he',
    'cheap body + control contrast sampling',
    'storefront console.error / pageerror (filtered noise)',
    'computed theme surface sanity on sampled routes',
  ],
    notCovered: [
      'pixel/screenshot regression',
      'full WCAG axe audit',
      'mobile breakpoints',
      'dark mode site theme',
      'per-component typography scale',
    ],
  }),
)