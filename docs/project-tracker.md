# AboLila — status

Updated: 18 Dec 2026. Arabic brand: **أبوليلى**. English: **AboLila**. Hebrew: **אבוליילי**. Locales: ar, en, he. Checkout is **cash on delivery only**.

Live board is the Project tracker. This file is the same picture for GitHub.

## AS-26 (18 Dec 2026) — build/test + store.config

- Verified on `main` @ `1d8ebda`. No remote Claude branch (`claude/*` / lookbook / social / store.config).
- `pnpm build` + `pnpm test:store`: **pass** (no Cursor code fixes required).
- `src/config/store.config.ts`: **not on main yet**. Trial values remain scattered (zones seed ₪25/30/35, WhatsApp `+972-59-900-0000` + chat `971XXXXXXXX`, social `href=#`, Unsplash images). Owner must supply real business data — do not invent.
- App secrets: `SEED_ADMIN_PASSWORD` + `IMAGE_AI_API_KEY` **bound**. Real product photos still pending.
- Owner: Claude Settings → Capabilities must allow `binaries.prisma.sh` (Cursor cannot change Claude’s product settings).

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

- Prefer a single `src/config/store.config.ts` (Claude planned) once it lands — until then values are trial/scattered
- Delivery fees by zone, city, and address rules (current trial: WB ₪25, Jerusalem ₪30, other ₪35)
- Delivery company names and settlement rules (`delivery-companies` API still 501)
- Tax rate (legacy seed had `17`; not in primary seed settings)
- WhatsApp + social links + logo (messages use trial WhatsApp; social still `#`)
- Real product photos (seed uses Unsplash; `IMAGE_AI_API_KEY` is bound for AI studio)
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
