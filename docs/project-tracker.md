# AboLila — status

Updated: 18 Dec 2026. Arabic brand: **أبوليلى**. English: **AboLila**. Hebrew: **אבוליילי**. Locales: ar, en, he. Checkout is **cash on delivery only**.

Live board is the Project tracker. This file is the same picture for GitHub.

## Codespaces / local dev

- **Create:** https://github.com/codespaces/new?hide_repo_select=true&ref=main&repo=Abolila/estore-clothes-abolila-test
- **Setup:** `bash .devcontainer/setup.sh` (Postgres via Docker in Codespaces, `pnpm install`, `prisma generate`, `db push`, **`prisma db seed`** — full demo catalog)
- **Run:** `pnpm dev` → store at port **3000** (`/ar`, `/en`, `/he`)

## Release tags

- `stable-2026-12-17` — post-merge baseline (delivery + COD checkout on main)
- `stable-2026-12-18` — campaigns on main + screen-pass fixes
- `stable-2026-12-18.1` — rich demo seed, cart/checkout fix, test report (see `docs/test-report.md`)
- `stable-2026-12-18.2` — full-store test pass, live admin orders/dashboard, manifest print fix

## Done on `main`

- Store + admin shells, Next.js 16, Prisma, ar/en/he RTL
- Address-based delivery fees (zones, quote API, admin zones, invoice adjust on orders)
- **Campaigns:** bulk/stack rules, discount matrix, multi-line checkout discounts, admin marketing UI; free shipping threshold from settings (default ₪200)
- **Screen pass (Dec 2026):** wishlist, returns, category, search, product detail, outfit builder — Next.js async `params`; admin sidebar labels via `admin.*` messages
- **Demo catalog seed:** 11 ACTIVE products, images, variants, ar/en/he, admins, zones, coupons/campaigns (`pnpm db:seed`)
- Cart storage unified (`abolila-cart`); checkout matches product quick-add
- **Test report:** `docs/test-report.md` (Dec 2026 deep pass)
- Admin login cookie fix; RBAC, AI models UI, settlements/delivery slices (partial stubs where noted)

## Screen pass coverage

Customer (ar/en/he): home, products, product detail, cart, checkout, order tracking, outfit builder, wishlist, search, category, returns.

Admin: login, dashboard, products, orders, delivery, preparation, settlements, translations, permissions, marketing (campaigns + matrix), AI, settings.

Automated helpers: `scripts/full-flow-walkthrough.mjs`, `scripts/extended-screen-pass.mjs` (117 routes × locales), `scripts/deep-store-test.mjs` (Playwright + API). Run after `pnpm exec playwright install chromium`.

## Closed superseded PRs

#7, #9, #10, #11 — head branches are ancestors of `main` (content already merged during integration).

## Still needs your numbers / assets

- Delivery fees by zone, city, and address rules (admin API / DB; defaults **0**)
- Delivery company names and settlement rules
- Tax, if any
- Logo and real product photos
- Change seed admin password (`admin@abolila-store.com` / demo password) before production

## Not in scope

- Visa or any online payment
- Paid APIs and online model calls