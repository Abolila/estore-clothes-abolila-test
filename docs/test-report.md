# AboLila store — test report

**Date:** 2026-12-18  
**Baseline:** `main` @ `stable-2026-12-18.6` (live UI / Tailwind fix)  
**Branch:** `cursor/fix-live-theme-assets-3da7` → `main`  
**Release tag:** `stable-2026-12-18.6`  
**Environment:** local PostgreSQL + `pnpm build` / `pnpm start` on port 3000  

Brand: **أبوليلى** / **AboLila** / **אבוליילי**. Checkout: **cash on delivery only**.

## Root cause (live “pure HTML”)

Production CSS was ~3KB with design tokens only — `@import "tailwindcss"` never expanded because `next.config.ts` lacked the Next.js 16 `@tailwindcss/turbopack` loader. HTML carried utility classes (`flex`, `grid`, …) with no matching CSS → unstyled storefront.

## Summary

| Area | Result |
|------|--------|
| `permissions-unit.ts` (RBAC matrix) | **Pass** |
| `security-api-smoke.mjs` (publish blockers + Tailwind wire check) | **Pass** |
| `ui-ux-smoke.mjs` (monochrome tokens, brand, contrast sampling) | **Pass** |
| `full-flow-walkthrough.mjs` | **Pass** |
| `extended-screen-pass.mjs` (129 routes × ar/en/he) | **Pass** |
| `deep-store-test.mjs` (API + Playwright) | **Pass** |
| `exhaustive-ui-api-pass.mjs` (UI buttons/links/scroll/RBAC/security) | **Pass** |
| Database seed / empty-DB publish bootstrap | **Pass** |
| CSS bundle after fix | **~70KB+ with `.flex`, `.bg-black`, etc.** |

## How to run

```bash
cp .env.example .env
# Postgres on localhost:5432
pnpm install
pnpm exec prisma db push
pnpm db:seed
pnpm build && pnpm start
pnpm exec playwright install chromium
pnpm test:store
```

### Demo credentials

| Role | Email | Password |
|------|-------|----------|
| Admin (primary) | `admin@abolila-store.com` | `SEED_ADMIN_PASSWORD` or DB-derived |
| Staff (limited RBAC) | `staff@abolila.com` | `SEED_STAFF_PASSWORD` or DB-derived |

---

## Route inventory

### Customer pages (`src/app/[locale]/…`)

| Route | ar | en | he | Notes |
|-------|:--:|:--:|:--:|-------|
| `/` home | ✓ | ✓ | ✓ | Brand + RTL/LTR |
| `/products` | ✓ | ✓ | ✓ | |
| `/products/[slug]` | ✓ | ✓ | ✓ | OOS linen variant |
| `/category/[slug]` | ✓ | ✓ | ✓ | men, women, kids, shoes, accessories |
| `/cart` | ✓ | ✓ | ✓ | `abolila-cart` |
| `/checkout` | ✓ | ✓ | ✓ | COD only |
| `/order-confirmation` | ✓ | ✓ | ✓ | Requires `orderNumber` + `phone` |
| `/order-tracking` | ✓ | ✓ | ✓ | |
| `/outfit-builder` | ✓ | ✓ | ✓ | |
| `/wishlist` | ✓ | ✓ | ✓ | |
| `/search` | ✓ | ✓ | ✓ | `?q=shirt` |
| `/returns` | ✓ | ✓ | ✓ | |
| `/contact` | ✓ | ✓ | ✓ | **Added this cycle** |
| `/privacy` | ✓ | ✓ | ✓ | **Added** |
| `/terms` | ✓ | ✓ | ✓ | **Added** |
| `/shipping` | ✓ | ✓ | ✓ | **Added** |

### Admin pages

Dashboard, products (+ new, `[id]`, prints), orders, delivery (+ manifest print), preparation, settlements, customers, inventory, marketing (campaigns), reports, settings (+ translations, permissions, delivery companies), AI, attribute templates, product attributes, legacy translations, login (wrong-password UI × 3 locales).

### API routes (`src/app/api/…`)

| Path | Auth | Tested |
|------|------|--------|
| `/api/auth/login`, `logout`, `me`, `register` | Public / session | login 401/200 |
| `/api/products`, `/products/[id]`, `/slug/[slug]` | Mixed | catalog |
| `/api/categories` | Public | GET **fixed** (orderBy slug) |
| `/api/cart/validate` | Public | concurrent POST |
| `/api/coupons/validate` | Public | valid/invalid |
| `/api/orders` GET | **orders.view** | 401 unauth, 200 admin |
| `/api/orders` POST | Public guest COD | phone normalize, OOS, invalid phone |
| `/api/orders/track` | Public | phone + orderNumber |
| `/api/orders/[id]`, status, assign-courier, cash-collection | RBAC | via admin UI |
| `/api/store/delivery-zones`, `delivery-quote` | Public | quote |
| `/api/store/checkout/discounts` | Public | WELCOME10 |
| `/api/store/settings/public` | Public | freeShippingMinOrder |
| `/api/settlements` | RBAC | GET empty, POST **501** |
| `/api/admin/campaigns`, `discount-matrix` | RBAC | staff **403** |
| `/api/admin/ai/models`, `reload` | RBAC | health block (service optional) |
| `/api/admin/delivery-zones`, translations | RBAC | screen pass |
| `/api/delivery-companies` | RBAC | **501** stub |
| `/api/translations`, `/api/activity`, outfit, attributes | Public/admin | smoke |

### Critical libs

`checkout/page.tsx`, `campaign-engine.ts`, `load-checkout-discounts.ts`, `cart.ts`, `cart-context.tsx`, `delivery-pricing.ts`, `permissions.ts`, `api-auth.ts`, `auth.ts`, `prisma/seed.ts`, `normalizePhone` / `validatePhone` in `utils.ts`.

---

## Scenario matrix (addendum coverage)

| Scenario | Result |
|----------|--------|
| Happy path catalog → cart → checkout | **Pass** |
| Multi-locale ar/en/he RTL/LTR | **Pass** |
| Empty cart / missing confirmation params | **Pass** (UI states) |
| Invalid phone (UI + API) | **Pass** |
| Bad coupons | **Pass** |
| Out-of-stock line | **Pass** |
| Concurrent cart validate | **Pass** |
| Wrong tracking phone | **Pass** (404) |
| Unauthorized admin API (`GET /api/orders`) | **Pass** (401) |
| Staff RBAC (campaigns 403, settlements UI denied) | **Pass** |
| Print formats (slip, receipt, label, manifest) | **Pass** |
| Campaigns + discount matrix | **Pass** |
| Image AI health | **Pass** (documents unreachable service) |
| Settlements stub | **Pass** (501 documented) |
| Every screen link scan (footer/header) | **Pass** |
| Scroll + load time &lt; 15s per route | **Pass** |
| Fixed overlay blocking center click | **Pass** (none &gt;55% viewport) |
| Safe admin `type="button"` clicks | **Pass** |

---

## Fixes in this cycle

1. **Publish security:** `GET /api/orders` auth-only, no `orderNumber`/`phone` on list API; JWT_SECRET fail-closed in production; RBAC on translation/product/attribute mutations; image-ai via admin + optional service key; no auto demo seed on publish unless `ALLOW_DEMO_SEED=true`.
2. **Guest confirmation:** `/api/orders/track` + phone query; checkout passes phone on redirect.
3. **Phone:** `normalizePhone()` on create/track; invalid → 400.
4. **Dead links:** `/contact`, `/privacy`, `/terms`, `/shipping` (ar/en/he); account icon → order tracking.
5. **Categories API:** `orderBy slug` fix.
6. **Tests:** `security-api-smoke.mjs`, exhaustive pass, permissions unit.

---

## Visual / UX: automated vs not covered

**`ui-ux-smoke.mjs` (in `pnpm test:store`) checks:**

- `globals.css` monochrome tokens (`--background` white, `--foreground` near-black; no purple/cream in base tokens)
- Storefront routes free of `purple-*`, `violet-*`, `indigo-*`, `fuchsia-*`, `cream-*` Tailwind classes
- Brand visible on home in ar / en / he
- Sampled body text and primary control contrast (simple WCAG-style ratio; not a full audit)
- Browser **console `error` / `pageerror`** on storefront routes (ignores favicon/font 404 noise)
- Computed-style sanity (no invalid/transparent primary surfaces on key controls)

**i18n / console:** Runtime loads `/messages/{locale}.json` (not legacy `src/messages/`). Missing keys log `MISSING_MESSAGE` in the browser console and fail `ui-ux-smoke`.

**Theme debugging note:** `globals.css` uses hex for `--background` / `--foreground` on `body`, while Tailwind `theme.extend` maps `primary` as `hsl(var(--primary))`. Do not mix hex into HSL-wrapped tokens — invalid values like `hsl(#ffffff)` show in DevTools and fail `ui-ux-smoke` computed checks. Admin UI still uses `primary-50`…`primary-800` scale classes; full gray scale mapping is not automated yet.

**Still not automated (documented gaps):**

- Pixel / screenshot regression (per route, locale, breakpoint)
- Full axe-core or WCAG 2.2 audit
- Mobile / tablet viewports (tests use 1280×900)
- Site-wide dark mode
- Admin-only accent colors (some admin status chips may still use non-gray accents)
- Hero photography, image CDN assets, print CSS fidelity

---

## Remaining risks / documented stubs

- Social icons use `href="#"` until marketing provides URLs.
- Admin **customers**, **inventory**, **reports** pages show “coming soon” (gate + copy only).
- **Settlements** and **delivery-companies** POST/PUT return **501** until models wired.
- **SmartSearch** image search UI marked coming soon.
- Unsplash images need network egress.
- **Production:** rotate demo passwords; set real zone fees.

---

## COD-only confirmation

Automated walks assert no card/Stripe/PayPal on checkout when cart is seeded; COD wording in ar/en/he.

---

## 2026-12-18 — Claude pass (sandbox without Prisma query engine)
**Run and passed:** `tsc --noEmit` (whole project); eslint on changed files (no new errors); i18n parity 361/361/361; Playwright audit of 15 routes × ar/en/he × desktop/mobile for header/footer presence, horizontal overflow and text contrast; visual check of home hero and category tiles (ar desktop, he mobile).
**Not run (needs DB / Prisma engines):** `pnpm build`, `prisma db push`/seed, **`pnpm test:store`**, DB-backed pages (`/products`, `/category/*`, checkout submit, admin flows). **Cursor/Codespace must run `pnpm build && pnpm test:store` before merge.**
**Known pre-existing:** lint errors in `ProductDetailClient.tsx` and `ChatWidget.tsx`; admin settlements/delivery-companies return 501.
