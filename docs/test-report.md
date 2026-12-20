# AboLila store — test report

**Date:** 2026-12-20  
**Branch:** `cursor/sales-optimization-5574` (sales optimization purchase path)  
**Environment:** local PostgreSQL + `pnpm build` / `pnpm start` on `127.0.0.1:3000`

Brand: **أبوليلى** / **AboLila** / **אבוליילי**. Checkout: **cash on delivery only**.

## Summary (sales optimization)

| Area | Result |
|------|--------|
| `pnpm build` | **Pass** |
| permissions, preview, visual-search, sales-optimization unit | **Pass** |
| security-api-smoke, ui-ux-smoke | **Pass** |
| full-flow, extended-screen, deep-store | **Pass** (`fail: 0`, issueCount 0) |
| exhaustive-ui-api-pass | **Pass** (issueCount 0) |
| money-flow-e2e | **Pass** (`fail: 0`), including COD checkout ar/en/he at 1280 and 390 |
| contrast-audit | Soft notes only: 42 touch-target / admin overflow notes; script exit 0 |
| click-everything | **Pass** (issueCount 0) |
| visual-search-smoke | **Pass** |
| sales-optimization-journeys | **178 passed, 0 failed** after restarting the server to clear the 20 orders / IP / 15 min limit consumed by the earlier scripts |
| Browser COD path | Arabic desktop order `ABL-20261220-0S6Y`; English mobile order `ABL-20261220-BK86` |
| `pnpm lint` | **Fail**, pre-existing: 106 problems (55 errors, 51 warnings) |

A full `pnpm test:store` run reaches the journey file only after the earlier scripts have placed more than 20 orders from the same IP, so the journey duplicate-order and public-track checks return 429. Those two checks passed when the journey file was rerun on a fresh server process.

---

## Previous report (AS-34)

**Date:** 2026-12-18  
**Branch:** `cursor/catalog-100` (AS-34 — 100-product catalog + filters)  
**Environment:** local PostgreSQL + `pnpm build` / `pnpm start` on `127.0.0.1:3000`  

Brand: **أبوليلى** / **AboLila** / **אבוליילי**. Checkout: **cash on delivery only**.

## Summary (AS-34 catalog)

| Area | Result |
|------|--------|
| `pnpm exec tsc --noEmit` | **Pass** |
| i18n key parity (ar/en/he) | **Pass** (428 keys) |
| `pnpm build` | **Pass** |
| `pnpm test:store` (all scripts) | **Pass** |
| deep-store catalog ≥100 | **Pass** (100) |
| categories non-empty | **Pass** (men/women/kids/shoes) |
| 5 filter combinations | **Pass** |
| `/products` ar/en/he | **Pass** |
| No max update depth | **Pass** |
| `click-everything.mjs` | **Pass** (0 issues) |

Screenshots: `/opt/cursor/artifacts/catalog-100/` (home, products+filters, PDP, cart, checkout, admin dashboard/products × ar/en/he × desktop/mobile).

Merged PR #31 → tag `stable-2026-12-18.11`. Live republish pending Auto-Publish confirmation if a prior publish was in flight.

---

## Previous report (AS-33)

**Date:** 2026-12-18  
**Branch:** `claude/live-store-fixes-v2` (AS-33 Claude package v2 — cart render-loop / dead clicks)  
**Base:** `origin/main` @ `44c373f` (PR #26 + #27)  
**Environment:** local PostgreSQL 16 + `pnpm build` / `pnpm start` on `127.0.0.1:3000`  

Brand: **أبوليلى** / **AboLila** / **אבוליילי**. Checkout: **cash on delivery only**.

## Summary (AS-33)

| Area | Result |
|------|--------|
| `permissions-unit.ts` | **Pass** |
| `security-api-smoke.mjs` | **Pass** |
| `ui-ux-smoke.mjs` | **Pass** |
| `full-flow-walkthrough.mjs` | **Pass** |
| `extended-screen-pass.mjs` | **Pass** |
| `deep-store-test.mjs` | **Pass** |
| `exhaustive-ui-api-pass.mjs` | **Pass** |
| `money-flow-e2e.mjs` | **Pass** |
| `contrast-audit.mjs` | **Pass** (hard gate; soft notes remain) |
| `click-everything.mjs` | **Pass** (0 issues) |
| Tailwind `@tailwindcss/turbopack` | **Present** |

## What this branch fixed

- `CartProvider` infinite `abolila-cart-updated` → `setItems` loop froze hydration (nothing clickable).
- Font `<link>` tags moved into locale layout `<head>`.
- Store header: removed `backdrop-blur` that clipped the mobile drawer.

---

## Previous report

# AboLila store — test report

**Date:** 2026-12-18  
**Branch:** `cursor/prompts-2-10-followup-58ba` (Prompts 2–7 follow-up after AS-27 PATH A)  
**Prior merge:** PR #26 → `main` @ `fa9587f` / tag `stable-2026-12-18.7`  
**Environment:** local PostgreSQL 16 + `pnpm build` / `pnpm start` on `127.0.0.1:3000`  

Brand: **أبوليلى** / **AboLila** / **אבוליילי**. Checkout: **cash on delivery only**.

## Summary

| Area | Result |
|------|--------|
| `permissions-unit.ts` | **Pass** |
| `security-api-smoke.mjs` | **Pass** (added settlements/delivery/admin/returns negatives) |
| `ui-ux-smoke.mjs` | **Pass** |
| `full-flow-walkthrough.mjs` | **Pass** |
| `extended-screen-pass.mjs` | **Pass** |
| `deep-store-test.mjs` | **Pass** |
| `exhaustive-ui-api-pass.mjs` | **Pass** |
| `money-flow-e2e.mjs` (**new**, Prompt 2) | **Pass** (36/36) |
| `contrast-audit.mjs` (**new**, Prompt 3) | **Pass** (hard gate; soft notes remain) |
| `click-everything.mjs` (**new**, Prompt 4) | **Pass** (34 screens) |
| Tailwind `@tailwindcss/turbopack` | **Present** |

## Money-flow coverage (Prompt 2)

- Zone fees + tax (West Bank 0%, Jerusalem/Israel 17%)
- Gift wrap server-side (client 9999 → config ₪10)
- Client `total` tampering ignored
- Guest COD +970/+972 → track; wrong phone 404
- WELCOME10 + FREESHIP validate
- Admin: PENDING→CONFIRMED→PREPARING→courier→OUT_FOR_DELIVERY→DELIVERED→cash→settlement→SETTLED
- Cancel restock verified via stock restore
- Checkout COD copy @1280 + 390 (ar/en/he)

## Also in this pass

- Catalog i18n keys for category/search breadcrumbs/counts (`messages/{ar,en,he}.json` parity **392**)
- Removed `@ts-nocheck` from `api/categories` + `api/product-attributes`; null-safe template lookup
- `LOGIN_RATE_LIMIT_MAX` env for long local suites (default still 20)

## Remaining debt (Prompts 5–9 not fully closed)

- ~9 files still `@ts-nocheck` (admin order/product print, image variations, outfit suggest, …)
- Contrast soft notes: small touch targets; admin tables scroll at 390px
- Real photos / Meta publish / WhatsApp notifications still need owner secrets + assets
- Full ICU/locale string sweep incomplete

## How to run

```bash
pnpm build && pnpm start
ALLOW_DEMO_SEED=true pnpm db:seed:demo   # after build seed wipe
LOGIN_RATE_LIMIT_MAX=200 BASE_URL=http://127.0.0.1:3000 pnpm test:store
```
