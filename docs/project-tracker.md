# AboLila — status

Updated: 17 Dec 2026. Arabic brand: أبوليلى (one word). English: AboLila. Hebrew: אבוליילי. Locales: ar, en, he. Checkout is **cash on delivery only**.

Live board is the Project tracker. This file is the same picture for GitHub.

## Done on `main`

- Project foundation (Next.js, Prisma, Arabic/English/Hebrew, store and admin shells)
- Screen guide for customer and admin flows
- Image processing service (Python CPU, `apps/image-ai`) and optional ONNX models
- Cart and guest checkout (COD)
- Deployment and security documentation
- Product catalog, outfit builder, attributes, premium storefront discovery (merged)
- Admin panel, RBAC, AI models UI, delivery settlements slice (partial schema stubs where noted)
- Project status file on GitHub
- Codespaces / Gitpod dev environment (`.devcontainer/`, `.gitpod.yml`)
- **Address-based delivery fees**: zones, cities, and address rules in Postgres (`DeliveryZone`, `DeliveryCity`, `DeliveryAddressRule`); quote API `POST /api/store/delivery-quote`; checkout uses API rates (defaults **0** until admin sets them); orders store `shipping` as delivery fee; admin **Adjust order invoice** on order detail (`PATCH /api/orders/[id]` for fee and totals, COD locked)

## Admin: delivery pricing

- `GET /api/store/delivery-zones` — checkout
- `GET|POST /api/admin/delivery-zones`, `PATCH /api/admin/delivery-zones/[id]` — edit `baseRate`, cities, and `addressRules` (no hardcoded city prices in repo)
- Seed placeholders: West Bank, Jerusalem, other areas — all rates **0** until you set them

## Not in scope

- Visa or any online payment
- Paid APIs and online model calls
- Full courier settlement models (API returns empty/501 until extended)

## Still needs your numbers

- Delivery fees by zone, city, and address rules (set in admin API or DB)
- Tax, if any
- Delivery company names
- Logo and real product photos
- Change seed admin passwords before production

## Release

- Tagged on `main` after green `pnpm build`: `stable-2026-12-17`

## In progress: campaign discounts (branch)

- `PromotionCampaign`, `DiscountMatrixRule`, `OrderDiscountLine` in Prisma
- Checkout `POST /api/store/checkout/discounts` — stacked discounts + free-shipping threshold from settings
- Admin marketing UI — campaigns + discount matrix (COD only; no invented campaign dates)

## Dev / Codespaces (on `main` after PR #14)

- `.devcontainer/setup.sh`: copy `.env` for Prisma, optional `seed-demo` after `db push`
- Admin login: auth cookie set with `await` (session persists in browser)
- Store `/products`: lists live `ACTIVE` catalog (not placeholders)
- `prisma/seed-demo.ts`: one demo product for cart/checkout flows locally