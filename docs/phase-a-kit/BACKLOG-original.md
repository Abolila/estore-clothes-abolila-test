# ABOLILA STORE — Backlog
<!-- Format: ## TASK-ID | STATUS | tags | depends: ...
     STATUS: TODO | IN_PROGRESS | REVIEW | DONE | BLOCKED
     To add work: append a new block with status TODO and clear acceptance criteria. -->

# Phase 0 — Foundation

## TASK-001 | TODO | backend,frontend | depends: -
Scaffold monorepo: Next.js (TypeScript, App Router) in apps/web, pnpm workspaces, Tailwind, shadcn/ui,
ESLint/Prettier, Vitest, Playwright, docker-compose (postgres, image-ai placeholder), .env.example, GitHub Actions CI.
Acceptance:
- `docker compose up -d db` + `pnpm --filter web dev` shows a page
- lint, typecheck, unit and e2e (one smoke test) pass in CI

## TASK-002 | TODO | frontend | depends: TASK-001
i18n + RTL + base layout: next-intl, `/ar` (default) and `/en`, `dir` switching, Arabic font (Cairo/Tajawal),
header (logo ABOLILA STORE, search, cart icon, account, language switch), footer, mobile bottom nav.
Acceptance:
- `/` redirects to `/ar`; switching language keeps the same page
- Layout correct in RTL and LTR at 375px and 1440px (Playwright screenshots)

## TASK-003 | TODO | backend | depends: TASK-001
Prisma schema for all core entities in PROJECT_BRIEF §6 + migrations + seed
(categories Men/Women/Kids tree, 30 demo products with variants, delivery zones, admin user from env).
Acceptance:
- `prisma migrate dev` and `prisma db seed` run cleanly
- Indexes on slug, status, createdAt, sku

# Phase 1 — Auth

## TASK-004 | TODO | backend,frontend | depends: TASK-002, TASK-003
Auth.js: register/login with phone or email + password (argon2), logout, forgot-password stub,
roles CUSTOMER/STAFF/ADMIN, middleware protecting `/admin` and `/account`, rate limit on login.
Acceptance:
- Customer cannot open any /admin page or call admin actions (tested)
- 6th failed login in 10 minutes is rate-limited

# Phase 2 — Catalog

## TASK-005 | TODO | backend,frontend | depends: TASK-004
Admin categories CRUD (tree, bilingual names, slug, image, sort order).
Acceptance:
- Admin can create Men → Shirts; appears in storefront menu in AR and EN

## TASK-006 | TODO | backend,frontend | depends: TASK-005
Admin products CRUD: bilingual name/description, gender, category, brand, tags, specifications
(material, fit, care, origin, season), variants table (size × color, SKU, price, compare-at price, stock), status draft/active/archived, CSV import/export.
Acceptance:
- Product with 3 sizes × 2 colors saved with per-variant stock
- Draft products not visible on storefront

## TASK-007 | TODO | backend,frontend | depends: TASK-006
Image upload pipeline: drag & drop multi-upload, reorder, set main image, delete; validate real MIME, max 10MB;
sharp re-encode to WebP in 3 sizes; local storage in dev, S3-compatible adapter for prod.
Acceptance:
- Uploading a renamed .exe as .jpg is rejected
- Product page serves responsive WebP images

## TASK-008 | TODO | frontend,backend | depends: TASK-006
Storefront home (banners, new arrivals, best sellers, shop by Men/Women/Kids) + category listing with filters
(size, color, price, brand, in-stock) and sorting, pagination/infinite scroll.
Acceptance:
- Filters combine correctly and are reflected in URL
- Lighthouse mobile performance ≥ 90 on home

## TASK-009 | TODO | frontend,backend | depends: TASK-007
Product detail page: gallery (swipe, zoom), variant picker with stock state, size guide modal, specs table,
related products, sticky "Add to cart" on mobile, schema.org Product JSON-LD.
Acceptance:
- Out-of-stock variant cannot be added
- Correct texts in AR and EN

## TASK-010 | TODO | backend,frontend | depends: TASK-008
Search with Arabic normalization (أإآ→ا, ة→ه, ى→ي, strip tashkeel) + English, autocomplete suggestions.
Acceptance:
- Searching "قميص" and "قَمِيص" (with tashkeel) return the same results; "احذيه" finds "أحذية"; "shirt" works in EN

# Phase 3 — Cart & Checkout (COD)

## TASK-011 | TODO | backend,frontend | depends: TASK-009
Cart for guests (signed cookie) and customers (DB), merge on login, quantity update, remove, stock re-check.
Acceptance:
- Guest cart survives refresh and merges into account after login

## TASK-012 | TODO | backend,frontend | depends: TASK-011
Checkout COD: name, phone validation, delivery zone → fee, address, notes, coupon field; server recalculates
all totals in a DB transaction; creates Order (PENDING) + OrderItems snapshot; admin email notification.
Acceptance:
- Tampering price in the request has no effect (tested)
- Two simultaneous orders for last item: only one succeeds

## TASK-013 | TODO | backend,frontend | depends: TASK-012
Order confirmation page + invoice PDF (AR/EN, logo, sequential number ABL-YYYY-NNNNNN) + public order tracking
by order number + phone (rate limited).
Acceptance:
- Arabic PDF renders correctly (RTL, Arabic font)
- Wrong phone for an order number reveals nothing

## TASK-014 | TODO | frontend,backend | depends: TASK-013
Customer account: profile, addresses, order history with status timeline, invoice download, wishlist, re-order.
Acceptance:
- Customer sees only their own orders (tested with two users)

# Phase 4 — Admin Operations

## TASK-015 | TODO | backend,frontend | depends: TASK-012
Admin orders: list + filters, detail, status workflow with history; stock reserved on CONFIRMED,
restored on CANCELLED/RETURNED; invalid transitions blocked.
Acceptance:
- DELIVERED → PENDING is rejected
- Stock numbers correct after confirm then cancel

## TASK-016 | TODO | backend,frontend | depends: TASK-015
Delivery orders: create from confirmed order (courier name/phone or company, COD amount, zone),
printable delivery note PDF (A5 + 80mm thermal) with QR of order number; bulk print.
Acceptance:
- Printing 10 selected orders produces one PDF with 10 notes

## TASK-017 | TODO | backend,frontend | depends: TASK-015
Reports dashboard: sales by day/week/month, by category, by product, top sellers, orders by status and zone,
cancel/return rate, low/out of stock, new vs returning customers; date range; CSV/Excel export.
Acceptance:
- Report totals match seeded test data exactly (unit test)

## TASK-018 | TODO | backend,frontend | depends: TASK-012
Coupons (% / fixed, min order, expiry, usage limit) + delivery zones CRUD + banners CRUD + store settings
(name, logo, phone, WhatsApp, currency, policies pages).
Acceptance:
- Expired or over-limit coupon is rejected server-side

## TASK-019 | TODO | backend,frontend | depends: TASK-015
Staff users management (Admin only), audit log of all admin actions with filters, low-stock alert threshold.
Acceptance:
- Staff cannot access settings, users, or audit log

# Phase 5 — Image AI

## TASK-020 | TODO | backend | depends: TASK-007
apps/image-ai: Python FastAPI service with `/remove-bg` (rembg → white or studio background),
`/enhance` (Real-ESRGAN x2 upscale + light sharpen), `/health`; Dockerfile; works on CPU.
Admin "Enhance image" button: shows before/after, keep original, admin chooses which to use.
Acceptance:
- Enhanced image saved as new version; original never lost
- If image-ai is down, admin sees a friendly error and upload still works

# Phase 6 — Hardening & Launch

## TASK-021 | TODO | backend | depends: TASK-019
Security hardening: security headers + CSP, rate limits review, dependency audit in CI, upload checks,
session settings, error pages without stack traces, OWASP checklist in docs/security.md.
Acceptance:
- securityheaders.com-style checks pass locally; `pnpm audit` has no high/critical

## TASK-022 | TODO | frontend | depends: TASK-017
Performance + SEO: sitemap, robots, hreflang, localized metadata, image sizes, caching, DB query review.
Acceptance:
- Lighthouse mobile ≥ 90 (performance, accessibility, SEO) on home, category, product

## TASK-023 | TODO | qa | depends: TASK-021, TASK-022
Full end-to-end regression: guest order → admin confirm → delivery note → delivered → report updated,
in AR and EN, mobile and desktop.
Acceptance:
- Full suite green in CI

## TASK-024 | TODO | backend | depends: TASK-023
Deployment: production docker-compose (web, db, image-ai, nginx/Caddy with HTTPS), backups for DB and images,
docs/deployment.md and docs/admin-guide-ar.md (Arabic admin user guide).
Acceptance:
- Fresh VPS deploy following the docs works end to end

# Phase 7 — Hebrew & Delivery to Jerusalem / Inside Israel

## TASK-025 | TODO | frontend,backend | depends: TASK-002, TASK-003
Hebrew locale: add `he` to next-intl (RTL), IBM Plex Sans Hebrew font, messages/he.json with full translation,
language switcher عربي / עברית / English, browser-language detection on first visit, hreflang ar/he/en,
Hebrew fields (nameHe, descHe) on products, categories, banners, zones, with fallback He → Ar → En.
Acceptance:
- Every page renders correctly in `/he` at 375px and 1440px (Playwright screenshots)
- No missing-translation keys in he.json (CI check fails the build)
- Admin forms show an עברית tab next to العربية and English

## TASK-026 | TODO | backend,frontend | depends: TASK-018
Delivery regions: West Bank, Jerusalem, Inside Israel → zones/cities (names AR/HE/EN) with fee, ETA days,
free-delivery threshold, courier, COD flag, active flag. Checkout asks region first, then city; fee shown live.
Phone validation for +970 and +972 mobiles (stored E.164). Seed a starter city list per region (editable in admin).
Acceptance:
- Choosing "Inside Israel" shows only that region's cities and its fee/ETA
- An inactive region or zone cannot be selected or submitted (server-side check)
- Both 059XXXXXXX (+970) and 05XXXXXXXX (+972) numbers are accepted; invalid ones rejected

## TASK-027 | TODO | backend | depends: TASK-016, TASK-025, TASK-026
Couriers per region: Courier entity (company, contact, language AR/HE), auto-assign on delivery order by zone,
delivery note PDF in the courier's language (Arabic or Hebrew), invoice PDF in the customer's language (AR/HE/EN).
Tax settings per region (VAT rate, incl./excl. display, tax ID on invoice) configured by Admin — no hard-coded rates.
Reports: orders, revenue and average delivery time by region and courier.
Acceptance:
- Hebrew PDF renders correctly (RTL, Hebrew font, numbers LTR)
- Changing a region's VAT setting changes new invoices only, never past ones
- BLOCKED until the owner confirms: courier companies per region, fees, VAT rules per region

# Phase 8 — AI Images, Videos & Animation

## TASK-028 | TODO | frontend | depends: TASK-008, TASK-022
Storefront motion: hero slideshow (crossfade + slow zoom), hero background video (MP4/WebM, poster, muted, autoplay, loop,
lazy, mobile vertical version), scrolling announcement strip, skeleton shimmer while images load, card hover lift and
second-image swap on hover. All motion off when `prefers-reduced-motion`.
Acceptance:
- Lighthouse mobile performance still ≥ 90 with the hero video on
- With reduced motion enabled, no animation runs (Playwright check)

## TASK-029 | TODO | backend,frontend | depends: TASK-020
`ai-media` service + admin "AI Studio": choose a style from docs/ai-media-prompts.md, generate from the real product photo,
review queue (approve / regenerate / reject), approved images attach to the product gallery or banners.
Provider adapter (swappable), prompt/model/seed saved per output, monthly budget cap, retries and timeouts.
Acceptance:
- Generated image never replaces the original; it is a new version awaiting approval
- Budget cap reached → generation blocked with a clear message
- BLOCKED until the owner picks the image provider and monthly budget

## TASK-030 | TODO | backend,frontend | depends: TASK-029
Short videos: 360° spin, before/after, weekly collection and shoe-step reels (9:16) and hero video (16:9);
code-built videos via a render job (ffmpeg), AI motion clips via the provider adapter; approval queue;
export for Instagram/Facebook/TikTok; hand-off to the social posting flow.
Acceptance:
- Weekly collection reel builds automatically every week from "new arrivals" and waits for approval
- Videos ≤ 15 s, ≤ 10 MB, H.264 MP4 + poster image
