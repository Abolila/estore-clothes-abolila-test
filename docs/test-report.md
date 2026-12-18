# AboLila store — test report

**Date:** 2026-12-18  
**Branch:** `cursor/demo-catalog-seed-0a76`  
**Environment:** local PostgreSQL + `pnpm build` / `pnpm start` on port 3000  

## Summary

| Area | Result |
|------|--------|
| Database seed (`pnpm db:seed`) | **Pass** |
| Storefront `/ar`, `/en`, `/he` | **Pass** (200, RTL/LTR) |
| Catalog (11 ACTIVE products, Unsplash images) | **Pass** |
| Cart → checkout (shared `abolila-cart` storage) | **Pass** after cart unification fix |
| Guest order API + tracking | **Pass** |
| Coupons / campaigns seeded | **Pass** (`WELCOME10`) |
| Admin login | **Pass** / **Pass** denied bad password |
| Playwright `full-flow-walkthrough.mjs` | **Pass** (0 issues) |
| Playwright `extended-screen-pass.mjs` | **Pass** |
| `deep-store-test.mjs` (API smoke) | **Pass** |

## How to run the seed

**Codespaces / devcontainer:** `setup.sh` runs `pnpm exec prisma db seed` after `db push`.

**Manual:**

```bash
cp .env.example .env   # set DATABASE_URL
docker compose up -d --wait db   # or local Postgres
pnpm install
pnpm exec prisma db push
pnpm db:seed           # same as: pnpm exec prisma db seed
pnpm dev               # or pnpm build && pnpm start
```

Open http://localhost:3000/ar — catalog should show products with images.

### Demo credentials (change before production)

| Role | Email | Password |
|------|-------|----------|
| Admin (primary) | `admin@abolila-store.com` | `admin123456` |
| Admin (legacy scripts) | `admin@abolila.com` | `admin123` |
| Staff | `staff@abolila.com` | `staff123` |

### Seeded demo data

- 5 categories, **11 ACTIVE** products with ar/en/he copy and Unsplash images  
- Variants (sizes/colors/stock), including **out-of-stock** linen shirt size M  
- Delivery zones (West Bank, Jerusalem, other) with sample rates  
- Coupon `WELCOME10`, auto discount, sale event, promotion campaign, gift wrap  
- Discount matrix rules  

## Automated tests run

```bash
pnpm start   # after build + seed
node scripts/full-flow-walkthrough.mjs
node scripts/extended-screen-pass.mjs
node scripts/deep-store-test.mjs
```

## Fixes made in this cycle

1. **`prisma/seed.ts`** — descriptions, `ACTIVE` products, admins, delivery, coupons/campaigns; works with current schema.  
2. **`.devcontainer/setup.sh`** — full `prisma db seed` instead of minimal demo-only seed.  
3. **Cart storage** — unified `abolila-cart` key; product quick-add and checkout now share cart (was `abolila_cart` vs `abolila-cart`).  
4. **Product card** — `pointer-events-none` on images so links are clickable during image fade-in.  
5. **Admin order detail/print** — aligned with Prisma `Order` / `OrderItem` (was 500).  
6. **Checkout empty state** — shows COD label when cart is empty.  
7. **Test scripts** — Playwright stability, `deep-store-test.mjs`, devDependency `playwright` + `tsx`.  

## Scenarios exercised

- Empty cart checkout page (COD label only)  
- Cart with line → checkout shows COD payment block (ar/en/he)  
- Invalid order tracking → 404  
- Valid order after API checkout → 200 track  
- Wrong admin password → 401  
- Coupon validation  
- Out-of-stock product page  
- Admin routes (products, orders, delivery, settlements, marketing, settings, AI)  
- RTL `ar`/`he`, LTR `en`  

## Remaining risks / not fully automated

- **Admin orders list** still uses static placeholder rows (detail/print use live DB).  
- **Unsplash** images need network in dev; offline Codespaces may show placeholders until images load.  
- **Settlements** API may return empty/501 per project scope.  
- **Production:** rotate all demo passwords; set real delivery rates.  

## COD-only confirmation

Checkout and APIs enforce **cash on delivery**; walkthrough asserts no card/Stripe/PayPal copy on checkout with items in cart.