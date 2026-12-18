# AboLila — status

Updated: 18 Dec 2026. Arabic brand: **أبوليلى**. English: **AboLila**. Hebrew: **אבוליילי**. Locales: ar, en, he. Checkout is **cash on delivery only**.

Live board is the Project tracker. This file is the same picture for GitHub.

## AS-27 (18 Dec 2026) — Claude live-store-fixes (PATH A)

- Applied Claude git bundle → branch `claude/live-store-fixes` tip `477cf50`, merged `origin/main` AS-26 docs.
- `prisma db push` + `pnpm db:seed` + `pnpm images:demo` + `ALLOW_DEMO_SEED=true pnpm db:seed:demo` — **pass**
- `pnpm build` — **pass**; Tailwind `@tailwindcss/turbopack` retained
- `pnpm test:store` — **pass** (updated settlements tests: real API returns 400 on empty body, not 501)
- Now on branch: `src/config/store.config.ts`, Lookbook, media/social/returns/settlements/delivery-companies, schema sync
- Remaining: Prompts 2–9 depth (E2E money walk extras, contrast/click scripts, `@ts-nocheck` debt, i18n cleanup, Meta tokens)
- Owner still supplies real zone fees / social URLs / product photos; App Secrets for Meta if publishing

## AS-26 (18 Dec 2026) — build/test + store.config

- Verified on `main` @ `1d8ebda` at the time (later `38e3a8e` docs). Claude package was missing then; now applied in AS-27.
- App secrets: `SEED_ADMIN_PASSWORD` + `IMAGE_AI_API_KEY` **bound**. Real product photos still pending.

## Codespaces / local dev

- **Create:** https://github.com/codespaces/new?hide_repo_select=true&ref=main&repo=Abolila/estore-clothes-abolila-test
- **Setup:** `bash .devcontainer/setup.sh` (Postgres via Docker in Codespaces, `pnpm install`, `prisma generate`, `db push`, **`prisma db seed`** — full demo catalog)
- **Run:** `pnpm dev` → store at port **3000** (`/ar`, `/en`, `/he`)

## Release tags

- `stable-2026-12-17` — post-merge baseline (delivery + COD checkout on main)
- `stable-2026-12-18` — campaigns on main + screen-pass fixes
- `stable-2026-12-18.1` — rich demo seed, cart/checkout fix, test report (see `docs/test-report.md`)
- `stable-2026-12-18.2` — full-store test pass, live admin orders/dashboard, manifest print fix
- `stable-2026-12-18.3` — exhaustive UI/API pass, legal pages, orders API auth, phone normalize, categories API fix
- `stable-2026-12-18.4` — Grok Build publish security (JWT, RBAC mutations, seed gate, security-api-smoke)
- `stable-2026-12-18.5` — activity RBAC, orderCount server-side, image-ai API key, ui-ux-smoke (theme/console), i18n messages path
- `stable-2026-12-18.6` — **live UI fix**: wire `@tailwindcss/turbopack` (unstyled “pure HTML”), brand header/nav, JWT auto-derive, empty-DB seed, product crash from recently-viewed API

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

Automated helpers: `pnpm test:store` runs `permissions-unit.ts`, walkthrough, extended pass (129 routes × locales), `deep-store-test.mjs`, and `exhaustive-ui-api-pass.mjs` (links, scroll, overlays, RBAC, security). Run after `pnpm exec playwright install chromium`.

## Closed superseded PRs

#7, #9, #10, #11 — head branches are ancestors of `main` (content already merged during integration).

## Still needs your numbers / assets

- Replace trial values in `src/config/store.config.ts` (now on branch) with real zone fees, tax, courier names, WhatsApp, social URLs, logo
- Real product photos (demo SVGs + Unsplash; `IMAGE_AI_API_KEY` bound for AI studio)
- Meta Graph tokens for Facebook/Instagram publish (`FACEBOOK_*` / `INSTAGRAM_*` / page tokens — never commit)
- Admin password via App Secret `SEED_ADMIN_PASSWORD` (never commit real passwords)

## Not in scope

- Visa or any online payment
- Paid APIs and online model calls

## 2026-12-18 — Claude audit & fixes (branch `claude/live-store-fixes`)
- Moved `category`, `search`, `wishlist`, `returns`, `outfit-builder`, `products/[slug]` into the `(store)` group so they get header/footer (they rendered as bare HTML).
- Home rebuilt to the design-chat language: brand-first hero with 3 crossfading scenes, marquee, golden-ratio category tiles, why-us; new SVG assets in `public/images`; i18n'd (no inline locale ternaries).
- Removed fake social proof (random viewers / sold counts / purchase popup). ChatWidget FAQ corrected (it advertised card payments).
- Badges monochrome. Footer strings i18n'd.
- Next 16: async `params` in 10 admin pages; `useParams` in admin login + new product page. Added missing `auth.loginTitle/loginSubtitle/invalidCredentials` and `common.changeLanguage` (ar/en/he).
- Mobile header no longer overflows at 390px (en/he); wishlist/account moved into the drawer on small screens; language switcher opens on tap (was hover-only).
- Docs added: `agent-runbook.md`, `design-system.md`, `screen-guide.md`, `enhancement-ideas.md`, `requirements-matrix.md`, `ai-media-prompts.md`, `phase-a-kit/`.
- Follow-ups: see `docs/enhancement-ideas.md` Phase 1 and 4.
