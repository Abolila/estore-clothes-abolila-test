# Prompts for Cursor — ABOLILA STORE (أبوليلى)

Paste **PROMPT 0** first (it sets context and rules), then the numbered prompts one at a time, in order. Each prompt is self-contained.
Branch to start from: `claude/live-store-fixes` (2 commits on top of `main` @ `1d8ebda`). Never push straight to `main`; open a PR.

---
## PROMPT 0 — Context, rules, what Claude already did
```
Repo: Abolila/estore-clothes-abolila-test. Read, in order: docs/agent-runbook.md, docs/status-checklist.md,
docs/design-system.md, docs/requirements-matrix.md, docs/enhancement-ideas.md, src/config/store.config.ts.

HARD RULES: COD only (no card/online payment anywhere). ar/en/he, RTL for ar+he. Monochrome black/white/gray,
golden-ratio spacing. No fake data. No secrets in git. Tailwind stays wired via @tailwindcss/turbopack in next.config.ts.
EVERYTHING configurable lives in src/config/store.config.ts (brand, regions+tax, couriers, categories, social, hero, demo data) or .env —
never hardcode store data, URLs, prices, phone numbers, or tax in components/APIs.
Sequence for every change: finish ALL fixes -> rebuild -> pnpm test:store -> PR. Never test while fixes are unfinished.

CLAUDE ALREADY DID (do not redo; review and keep):
- Pages that rendered as bare HTML (category/search/wishlist/returns/outfit-builder/products) moved into the (store) route group.
- Home: brand-first hero, marquee, golden-ratio category tiles, featured products (DB), Lookbook teaser — all from config.
- Removed fake social proof; fixed COD violation in ChatWidget FAQ; monochrome storefront colors.
- Next 16 fixes: async params in admin pages, useParams in client pages, searchParams awaited in category/search.
- prisma/schema.prisma synced with the code (it was MISSING models the code already used): DeliveryCompany, OrderStatusHistory,
  OrderCashCollection, Settlement, StockLog + new CustomerAddress, ReturnRequest, MediaAsset, SocialPost; Order got
  paymentStatus/deliveryCompany*/trackingNumber/tax*/return*/refund*; OrderStatus got PREPARING/OUT_FOR_DELIVERY/RETURNED; DeliveryZone.taxRate.
- Real bugs fixed: order status transitions started from "NEW" but new orders are PENDING (no order could ever be confirmed);
  cancel crashed (item.variantId); audit/activity log wrong fields; PDP/category/search passed Prisma Decimal to client components;
  category/search read searchParams without await; product duplicate route targeted a non-existent schema.
- New APIs: delivery-companies CRUD, settlements (batch + receive), admin/{reports,customers,inventory,returns,media,social}, public /api/returns.
- New admin pages: Reports, Customers, Inventory, Returns, Media & Social (approval queue; nothing is public/posted until approved).
- Storefront: /lookbook (approved media only), returns request form, footer social links from config/env, per-region tax in checkout + order,
  gift-wrap price now server-side config (client could previously set it).
- Demo data: pnpm images:demo (55 local SVGs) + pnpm db:seed:demo (idempotent, config-driven: categories, 17 products/variants/images,
  regions+tax, 3 couriers, coupons, campaigns, customers, 6 orders incl. cash collection, a return, media assets, social drafts).

WHAT CLAUDE COULD NOT DO (sandbox had no Prisma engines/DB): run prisma db push/seed, pnpm build, pnpm test:store, or any DB-backed page.
=> EVERYTHING BELOW THAT TOUCHES THE DB IS UNTESTED. Your first job is to test it.
```

## PROMPT 1 — Make it run (blocker for everything else)
```
1. git fetch && git checkout claude/live-store-fixes. pnpm install && pnpm exec prisma generate.
2. pnpm exec prisma db push  (the schema changed: new models/columns/enum values. If the live DB has data, write a migration instead
   (prisma migrate dev --name sync_schema) — the new Order columns are all optional/defaulted, OrderStatus only gains values.)
3. pnpm db:seed && pnpm images:demo && ALLOW_DEMO_SEED=true pnpm db:seed:demo. Fix any seed error (the demo seed has never run).
4. pnpm build. Fix every type/build error. Then pnpm test:store. Fix every failure from the logs, rebuild, retest.
   Several scripts probably assume the old schema/status "NEW" — update the scripts, not the product rules.
5. Update docs/test-report.md with the REAL results (what passed, what failed, what you fixed).
```

## PROMPT 2 — Verify the money-critical flow end-to-end (browser, ar/en/he, desktop + 390px)
```
Walk this exact flow and fix whatever breaks, adding a Playwright check for each step to scripts/full-flow-walkthrough.mjs:
home -> category -> product detail (pick color+size) -> add to cart -> cart -> checkout as GUEST with phone +970... and +972...
(zone West Bank / Jerusalem / Inside Israel) -> verify: delivery fee per zone, TAX line only for zones with taxRate>0, free-shipping
over the configured threshold, WELCOME10 and FREESHIP coupons, buy-3-save-10% campaign, gift wrap price from config -> place order (COD only) ->
confirmation page -> /order-tracking with order number + phone.
Then admin: confirm the order (PENDING -> CONFIRMED -> PREPARING) -> assign courier -> OUT_FOR_DELIVERY -> DELIVERED ->
record cash collection -> create settlement -> receive amount -> cancel another order and verify stock is restored + StockLog row.
Server must be the source of truth for totals (never trust client amounts) — try tampering with the request body.
```

## PROMPT 3 — Visual + readability QA (the owner's #1 complaint)
```
Open EVERY storefront and admin screen in ar, en, he at 1280px and 390px (use real seeded data). For each screenshot check:
no black-on-black / gray-on-gray / white-on-white text, contrast >= 4.5:1 (3:1 large), text over images has a dark gradient scrim,
no horizontal scroll, touch targets >= 44px, RTL mirrored correctly (icons, arrows, padding start/end), no layout overflow.
Fix with design-system tokens only (docs/design-system.md). Add scripts/contrast-audit.mjs (Playwright, computes ratios) to test:store.
Admin screens still use shadcn-ish tokens and some green/yellow/blue badge variants — keep status colors only where they carry meaning.
```

## PROMPT 4 — Click every button
```
Write scripts/click-everything.mjs: for each screen, click every button/link/menu/tab/modal-trigger/language switch/cart control/
filter/sort/pagination and assert: no console error, no 4xx/5xx from the app, navigation lands on a real page. Any dead control gets wired
or removed. Pay special attention to: header drawer, language switcher (tap + keyboard), QuickView modal, wishlist heart, size/color selectors,
admin Media & Social (request generation, approve/reject, draft->approve->publish), Returns (approve -> item received -> restock), Inventory adjust.
```

## PROMPT 5 — Type safety debt (18 files hide errors behind @ts-nocheck)
```
Remove every `@ts-nocheck` (grep -rl). Claude measured the hidden errors; main ones left:
- admin/orders/[id]/page.tsx + print/page.tsx + delivery/manifest/print/page.tsx: Decimal passed where number|string expected, props shape mismatch (customerPhone etc.)
- admin/products/[id]/page.tsx: ProductImageStudio expects thumbnailUrl but ProductImage has none
- api/outfit/suggest/route.ts, api/product-attributes/route.ts (null category), api/categories, attribute-templates/[id], products/ProductsTable.tsx, admin images select/variations
Fix properly (convert Decimal with Number() at the server boundary — never pass Prisma Decimal into client components).
Also fix the lint errors: react-hooks/set-state-in-effect in checkout, order-confirmation, ProductDetailClient, admin panels, Header; purity (Date.now in render).
Goal: `pnpm lint` and `tsc --noEmit` both clean with zero ts-nocheck.
```

## PROMPT 6 — i18n cleanup (128 hardcoded `locale === "ar"` ternaries + English-only strings)
```
Move every inline translated string to messages/{ar,en,he}.json (keep key parity: run the script in docs/agent-runbook.md §7).
Known English-only/hardcoded spots: category page ("Home", "Showing X of Y", "No products found"), search page, product page breadcrumb ("Home"),
checkout zone placeholders, order-tracking labels, admin pages (Reports, Customers, Inventory, Returns, Media — English by design for now; add keys).
Use ICU plurals for counts. Dates/currency via Intl with the locale. Hebrew + Arabic must read naturally (review wording, not just translate).
```

## PROMPT 7 — Security + correctness review
```
Review as an attacker, then fix: (a) every API under src/app/api: auth + permission on admin routes, input validation (zod), rate limits on
public POSTs (returns, track, coupons/validate, login/register); (b) orders: price/discount/tax/shipping/gift-wrap computed server-side only;
stock decrement race (use a conditional update or transaction with check); coupon usage limits per user; (c) /api/orders/track must not
leak other customers' data; (d) JWT_SECRET required in production, cookies httpOnly+secure+sameSite; (e) CSP/headers in next.config.ts;
(f) image config: dangerouslyAllowSVG is enabled for the SVG placeholders — remove it once real photos replace them; (g) upload/AI image endpoints
validate type+size; (h) logs never print secrets. Add negative tests to scripts/security-api-smoke.mjs.
```

## PROMPT 8 — UI/UX polish (you lead design; Claude's version is a baseline)
```
Replace the SVG placeholders (public/images/{hero,categories,products,lookbook}) with real/AI photography (prompts in docs/ai-media-prompts.md,
styles also in src/config/store.config.ts mediaStyles). Keep monochrome UI; imagery may carry color. Improve: hero (3 scenes, optional looping
video with poster + prefers-reduced-motion), product cards (hover swap, quick add), PDP gallery (zoom, thumbnails), checkout (progress, inline
validation, zone picker), skeleton loading, empty states, toasts, favicon/OG images, PWA manifest. Keep golden-ratio spacing and 250ms motion.
Then wire IMAGE_AI_API_KEY end-to-end: admin Media -> "Request generation" -> service -> file saved -> PENDING in queue -> approve -> Lookbook.
```

## PROMPT 9 — Marketing + notifications (needs the owner's credentials in .env, never in git)
```
With META tokens in .env (FACEBOOK_PAGE_ID/TOKEN, INSTAGRAM_USER_ID/TOKEN, SITE_URL): test src/lib/social.ts against a test page (Instagram
needs a public JPG/PNG, not SVG). TikTok is unsupported until the app is audited. Add: WhatsApp Business Cloud API order notifications
(new order -> owner; status change -> customer, opt-in), Meta Pixel + Conversions API, TikTok pixel, a weekly "new arrivals" post DRAFT generator
(always needs admin approval). Scheduling: cron/n8n calling an authenticated endpoint.
```

## PROMPT 10 — Ship
```
Open ONE PR to main with: the verified fixes, updated docs/project-tracker.md + docs/test-report.md + docs/status-checklist.md.
After merge: republish to Grok Build, smoke test the live URL in ar/en/he (desktop+mobile), rotate demo passwords (SEED_ADMIN_PASSWORD),
set real zone fees/tax/courier names in the admin (or src/config/store.config.ts then re-seed), tag stable-YYYY-MM-DD.N.
```

---
## How Claude's work improves Cursor's
- Cursor no longer fights broken order flow: statuses, courier assignment, cash collection, settlements and stock logs now match the schema.
- One config file replaces scattered hardcoded data (regions/tax, couriers, social, brand, hero, demo catalog).
- Cursor keeps leading visual design; Claude supplies audits, scripts, schema/API/admin scaffolding, docs and review prompts.
- When Cursor changes the schema or config, update `docs/status-checklist.md` and re-run `pnpm db:seed:demo`.

## Critical bug fixed (Dec 18): dead links/buttons + language switch not working
Root cause: `CartProvider` (src/lib/cart-context.tsx) listened to `abolila-cart-updated` and called `setItems(new array)`; its save effect calls `saveCart()` which dispatches the same event -> infinite loop ("Maximum update depth exceeded") -> hydration never finished -> nothing clickable.
Fix: `sync` only updates state if stored cart differs. Also: font <link> tags moved from root fragment into <head> of [locale]/layout.tsx; mobile drawer was clipped by backdrop-blur on header (removed).
Cursor: never call setState with a fresh object/array inside a listener for an event your own effect dispatches. After merging, verify in browser console: zero "Maximum update depth" errors.
