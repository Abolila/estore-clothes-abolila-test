# AboLila store — test report

**Date:** 2026-12-18  
**Baseline:** `main` @ `9f4999c` (`stable-2026-12-18.1`)  
**Branch:** `cursor/full-store-test-4937`  
**Environment:** local PostgreSQL + `pnpm build` / `pnpm start` on port 3000  

## Summary

| Area | Result |
|------|--------|
| Database seed (`pnpm db:seed`) | **Pass** |
| Storefront `/ar`, `/en`, `/he` (RTL/LTR, brand copy) | **Pass** |
| Catalog (11 ACTIVE products) | **Pass** |
| Cart → checkout (shared `abolila-cart`, COD only) | **Pass** |
| Coupons / campaigns / checkout discounts API | **Pass** |
| Delivery zones + quote API | **Pass** |
| Guest order + tracking (valid / invalid / wrong phone) | **Pass** |
| Out-of-stock variant UI + checkout API rejection | **Pass** |
| Admin login (API + UI wrong password, ar/en/he) | **Pass** |
| **Admin orders list + dashboard** (live DB, no `AB-XYZ` placeholders) | **Pass** (fixed this cycle) |
| Admin prints (slip, receipt, label) + delivery manifest print | **Pass** |
| Settlements GET empty / POST `501` stub | **Pass** (documented) |
| `full-flow-walkthrough.mjs` | **Pass** (0 issues) |
| `extended-screen-pass.mjs` (117 routes, 3 locales) | **Pass** (0 issues) |
| `deep-store-test.mjs` (API + Playwright) | **Pass** |

## How to run

```bash
cp .env.example .env   # DATABASE_URL
# Postgres on localhost:5432 (docker compose or local install)
pnpm install
pnpm exec prisma db push
pnpm db:seed
pnpm build && pnpm start
pnpm exec playwright install chromium   # first time only
node scripts/full-flow-walkthrough.mjs
node scripts/extended-screen-pass.mjs
node scripts/deep-store-test.mjs
```

Open http://localhost:3000/ar — catalog should show products (Unsplash URLs need network).

### Demo credentials (change before production)

| Role | Email | Password |
|------|-------|----------|
| Admin (primary) | `admin@abolila-store.com` | `admin123456` |
| Admin (legacy scripts) | `admin@abolila.com` | `admin123` |
| Staff | `staff@abolila.com` | `staff123` |

Brand: **أبوليلى** / **AboLila** / **אבוליילי**. Checkout: **cash on delivery only**.

## Coverage (automated)

### Customer (each of `ar`, `en`, `he`)

Home, products list, product detail (in-stock + out-of-stock linen), cart, checkout, order tracking, outfit builder, wishlist, search (+ query), returns, categories (`men`, `women`, `kids`, `shoes`, `accessories`). Asserts `html[dir]` RTL vs LTR and brand on home.

### Admin (each locale)

Dashboard, products (+ new), orders, delivery, preparation, settlements, customers, inventory, marketing, reports, settings (+ translations, permissions, delivery companies), AI, attribute templates, product attributes, legacy translations page. Live order detail + print variants (`doc=receipt|label`) and delivery manifest print with real order id.

### API / edge cases (`deep-store-test.mjs`)

- Invalid coupon code  
- Delivery zones + POST quote  
- Authenticated settlements list; POST returns `501`  
- Public store settings (free shipping threshold)  
- Admin campaigns list  
- Guest checkout + track; wrong phone → `404`  
- Out-of-stock line → order `400`  
- Checkout discounts (`WELCOME10` + campaign stacking)  
- Bad admin password → `401`  

## Fixes in this cycle

1. **`admin/orders/page.tsx`** — loads orders from Prisma; uses `OrdersTable` (replaces static rows).  
2. **`admin/page.tsx` (dashboard)** — live stats, recent orders, top sellers from DB.  
3. **`OrdersTable.tsx`** — status workflow aligned with Prisma (`PENDING` → … → `DELIVERED`).  
4. **`delivery/manifest/print/page.tsx`** — async `params` / `searchParams` (Next.js 16); fixes `404` when printing manifests.  
5. **Test scripts** — expanded `extended-screen-pass.mjs` (117 URLs); deeper `deep-store-test.mjs`; placeholder checks in walkthrough.  

## Remaining risks

- **Unsplash** product images require egress; offline environments may show broken images until cached.  
- **Settlements** remain intentionally empty / `501` until delivery-company settlement models are wired.  
- **Dashboard** shows real totals but no month-over-month trend (demo stats removed).  
- **Production:** rotate demo passwords; configure real delivery rates.  

## COD-only confirmation

Walkthrough and checkout pages assert no card/Stripe/PayPal copy when cart has items; payment block shows COD wording in ar/en/he.