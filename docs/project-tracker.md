# AboLila — status

Updated: 22 Dec 2026. Arabic brand: **أبوليلى**. English: **AboLila**. Hebrew: **אבוליילי**. Locales: ar, en, he. Checkout is **cash on delivery only**. Main is `d9c31c0` with homepage slides and the homepage menu spacing fix. Tag `stable-2026-12-22.4` is on that commit. Public `abolila-store` is live at https://abolila-store.apps.grok.bot from commit `d9c31c0`. Anyone with the URL can open it without Grok Build sign-in.

Live board is the Project tracker. This file is the same picture for GitHub.

## Menu spacing merge, retest, and live store (22 Dec 2026)

- PR [#70](https://github.com/Abolila/estore-clothes-abolila-test/pull/70) merged from head `9fc06b7` → `main` `d9c31c0`. PR #67 and PR #69 stay open.
- Production retest of merged `main` `d9c31c03dfc14f4246b58b1e7fd0f287ddd05259`: `pnpm build` then `pnpm start`. Homepage ar/en/he at 1280 and 390. Desktop header height 72px. Logo, department links, and icons share center y=36. Drawer labels match the brand inset at 16px. Arabic and Hebrew letter-spacing stay normal. English keeps uppercase tracking. Homepage slides still open on `dress-1.jpg` and advance to the next slide. Cash on delivery and brand names أبوليلى / AboLila / אבוליילי stay in place.
- Annotated tag **`stable-2026-12-22.4`** is on `d9c31c0`.
- Public `abolila-store` is live at https://abolila-store.apps.grok.bot from commit `d9c31c0`. The owner made the store public after the public security review passed. https://abolila-store.apps.grok.bot/ar returns the storefront without Grok Build sign-in.
- Screenshots: Project store `media/main-retest-70/`.

## Homepage menu spacing (22 Dec 2026)

- Production check of `main` `f7792a2`: homepage header ar/en/he at 1280 and 390, plus the mobile drawer. Start and end insets were even at 21px. Department gaps were even at 20px. The spacing problems were vertical and drawer padding.
- Desktop logo sat 10.25px above the icon-button center, and department links sat 18px below it, because the brand and menu were stacked while the icons were centered on that stack. Logo-to-menu gap was 4px.
- Mobile drawer brand text started 16px from the panel edge. Menu labels started 32px in, from nav `p-4` plus link `px-4`.
- Fix: desktop logo, Women / Men / Kids / Shoes / Offers, and search / language / bag share one row and one vertical center. Drawer labels now start on the same 16px inset as the brand. Icon buttons keep a 4px gap. Arabic and Hebrew brand and menu letter-spacing stay normal. English keeps uppercase tracking.
- Dark header, brand names أبوليلى / AboLila / אבוליילי, cash on delivery, and homepage slides stay in place.
- Branch retest before merge: `pnpm build` then `pnpm start`. ar/en/he at 1280 and 390. Desktop header height 72px. Logo, department links, and icons share center y=36. Drawer label inset matches the brand at 16px. No horizontal overflow.
- Screenshots: Project store `media/menu-spacing/`.
- Merged in the section above. This docs follow-up is not merged.

## AS-74 — Homepage fashion slides (22 Dec 2026)

- Homepage hero is a slide carousel. The first slide stays the current catalog hero `dress-1.jpg`. Later slides are the approved fashion campaign photos plus the owner black abaya reference.
- Maintainer edit point: `src/config/homepage-slides.ts`. Add, remove, or reorder one object per slide. Put new photos in `public/images/homepage/`. Keep Arabic, English, and Hebrew alt text.
- Campaign photos in the list: `abaya-reference.jpg`, `hijabi-abaya-black.jpg`, `hijabi-abaya-color.jpg`, `young-man-black.jpg`, `young-man-white.jpg`, `young-man-oversized.jpg`, `kids-neat.jpg`, `kids-casual.jpg`, `family-soft.jpg`. The separate family portrait is not used.
- Title, subtitle, and Shop Now stay on the campaign card. Cash on delivery, Arabic/Hebrew RTL, English LTR, and brand names أبوليلى / AboLila / אבוליילי stay in place. Card payment is not added. Person try-on video stays off.
- Layout from the last release stays: Quick Add buttons, English tracking, Arabic and Hebrew connected menu labels.
- Local production retest: `pnpm build` then `pnpm start`. Homepage ar/en/he at 1280 and 390. First slide is `dress-1.jpg`. Next/previous and autoplay change slides. Shop Now stays on the campaign card. Quick Add still adds to the bag. Desktop Quick Add buttons stay aligned. Arabic and Hebrew menu labels keep normal tracking.
- Branch `cursor/homepage-fashion-slides-8463`. Not merged. Not published.

## Homepage layout polish (22 Dec 2026)

- Best-seller Quick Add buttons share one height and width across the row. Cards stretch to the same height and reserve two lines for available sizes, so wrapped names or size lists no longer drop a button below its neighbors.
- Desktop department links keep Latin tracking on English only. Arabic and Hebrew labels use normal tracking so letters stay connected and the menu does not open empty gaps. The dark header, catalog photos, cash on delivery, and brand names أبوليلى / AboLila / אבוליילי stay in place.
- Outfit preview stays the three catalog photo panels. Person try-on animation stays off.

## Stable retest and private republish (22 Dec 2026)

- PR [#63](https://github.com/Abolila/estore-clothes-abolila-test/pull/63) merged → `main` `5493054`. PR [#64](https://github.com/Abolila/estore-clothes-abolila-test/pull/64) merged → `main` `5fd8d02`.
- Production retest of `main` `5fd8d02b74dd82c8ccdacadc558413413a2c567f`: `pnpm build` then `pnpm start`. Homepage ar/en/he on desktop and mobile, cash on delivery, hidden draft/archived products, staff without `orders.view`, outfit preview, and receiving all passed.
- Tag **`stable-2026-12-22.1`** is on `5fd8d02`.
- Private republish of `abolila-store` was submitted for commit `5fd8d02`. The app stays private behind Grok Build sign-in. The update awaits owner confirmation. Cash on delivery, Arabic, English, and Hebrew are unchanged.
- Screenshots: Project store `media/main-retest/`. Report: Project store `internal/main-retest-2026-12-22.md`.

## AS-68 — Campaign homepage (22 Dec 2026)

- PR [#64](https://github.com/Abolila/estore-clothes-abolila-test/pull/64) merged → `main` `5fd8d02`, after PR #63.
- Store header is a compact dark bar: brand, Women / Men / Kids / Shoes / Offers, search, language, bag, and an RTL mobile drawer.
- Homepage hero, category cards, and best-seller row use real catalog photos. Campaign title, subtitle, Shop Now, hero photo, and category photos are stored in `homepage_campaign` and editable in admin Marketing.
- Category cards: Women `dress-1.jpg`, Men `jacket-1.jpg`, Shoes `sneaker-2.jpg`. The catalog has no child photo. Kids uses `tshirt-2.jpg`, the hanging tee already attached to kids tee products.
- Out-of-stock bestsellers stay off the row. Empty homepage sections stay hidden. Cash on delivery and ar/en/he stay in place.
- Local production retest after the rebase: `pnpm build` then `pnpm start`; ar/en/he desktop 1280 and mobile 390; Shop Now opens `/products`; Offers opens `/products?onSale=true`; admin campaign title edit round-trip; cash on delivery on checkout. `catalog-checkout-access-smoke` passed on the rebased tree.
- Screenshots: Project store `media/campaign-homepage/`.

## AS-69 — Catalog and checkout access fixes (22 Dec 2026)

- Public product slug page, `GET /api/products/slug/[slug]`, and unauthenticated product-attribute reads return 404 unless the product is `ACTIVE`.
- Checkout `POST /api/orders` rejects a non-positive or non-integer quantity, and rejects a product that is not `ACTIVE`. Cash on delivery is unchanged.
- Staff without `orders.view` see Access denied on order detail and print pages. Admin with order access can still open those pages.
- Admin product create requires size and color variants and stores them with opening stock. The new-product form asks for sizes, color, and opening stock before save.
- PR [#63](https://github.com/Abolila/estore-clothes-abolila-test/pull/63) merged → `main` `5493054`. Homepage was not redesigned in that change.

## AS-67 — Outfit product preview (22 Dec 2026)

- Optional instant preview on `/outfit-builder`: up to three catalog product photos (top, trousers, shoes/boots) side by side. Shopper can hide it. `OUTFIT_PREVIEW_ENABLED=0` turns it off.
- Outfit preview clothing count is the number of those catalog panels. No vision model on that page.
- Short person-clip animation stays **off**. This host has no GPU and no local open-source walking try-on weights. No stock footage and no fake try-on.
- Local image-ai weights stay gitignored. The outfit preview does not load them into Next.js.
- PR [#62](https://github.com/Abolila/estore-clothes-abolila-test/pull/62) merged → `main` `b68c6ff`. COD checkout unchanged.

## Current-state audit (22 Dec 2026) — Phase 1

- Local production check of `c90f1cb`. Homepage works in Arabic, English, and Hebrew on desktop and mobile, and it does not match the owner concept.
- After that check, `main` moved to `409f119` with supplier invoice receiving, then to `3d7d465` with cleanup and init scripts. Homepage, header, checkout, and product-detail files were unchanged in those updates. Receiving was not re-run in this audit.
- Full write-up: `docs/ABOLILA_CURRENT_STATE_AUDIT.md`.
- Later order, not started: campaign homepage, product experience, then smart inventory. Animation studio stays a later optional local service that can be disabled.
- This audit did not publish or change the live site. A later step can merge, tag, and privately republish after tests.

## AS-64 — Cleanup and init scripts (22 Dec 2026)

- **Init:** `pnpm init:store` (`scripts/init-project.sh`) — env files, dependency install, Postgres, `prisma generate`, schema apply (`db push` because this repo has no migrations folder), seed only when the catalog is empty. Does not print `SEED_ADMIN_PASSWORD` and does not set `admin`/`admin`.
- **Cleanup:** `pnpm clean` / `scripts/clean-run.sh` — stale `.next` (dev), caches, temp run files, leftover Next.js on port 3000 from this checkout. `pnpm start` uses `--mode=start` and keeps the production build.
- **Wired:** `predev` and `prestart` run the safe cleanup. `SKIP_CLEAN=1` skips it.
- **Preserved:** database, orders, `public/uploads`, `public/images`, `.env`, `node_modules`.
- **Reset:** `CONFIRM_SHOP_RESET=YES-RESET-ABOLILA pnpm reset:shop` only. Not part of start.
- **Docs:** README getting-started and script list; `docs/agent-runbook.md`.
- Updated onto `main` after [#59](https://github.com/Abolila/estore-clothes-abolila-test/pull/59) (`409f119`). PR [#60](https://github.com/Abolila/estore-clothes-abolila-test/pull/60) stays open for review.

## AS-62 — Supplier invoice photo receiving (21 Dec 2026)

- PR [#59](https://github.com/Abolila/estore-clothes-abolila-test/pull/59) merged → `main` `409f119`. Keep `abolila-store` private.
- Admin `/{locale}/admin/receiving`: camera/upload invoice + goods photos, supplier metadata, match lines to variant SKUs.
- **Photo proposal (real local models):** COUNT photo runs CLIP ViT-B/32 zero-shot clothing type + U²-Net separated-foreground count. Staff can correct proposed qty/type. Actual count confirmation is still required before stock commit + `StockLog` `RECEIVING`.
- Honest offline: if CLIP text/tokenizer or `u2net.onnx` is missing, no quantity or type is invented; UI lists the missing files. `IMAGE_AI_URL` is not required for this local path. Optional remote hook: `IMAGE_AI_COUNT_URL`.
- Setup download: `pnpm image-ai:models` (required CLIP vision/text, tokenizer, u2net). Weights stay gitignored.
- **Download confirmed 22 Dec 2026:** `pnpm image-ai:models` fetched all five required files; `image-ai:models:verify` checksums OK. Licenses: CLIP weights/tokenizer MIT; U²-Net Apache-2.0. Optional Real-ESRGAN files remain absent (not needed for count/type). Weight files were **not** committed.
- Limits: U²-Net counts separated blobs, not stacked identical garments. CLIP type is approximate. YOLOX/COCO was tested and rejected for clothing count (it labeled a shirt photo as chairs).
- Verified: receiving-unit, receiving-vision-smoke (flat-lay → qty 1, type shirt) after the fresh download, `tsc`, `pnpm build`, API smoke (count photo → staff correction → confirm → commit), ar/en/he admin pages 200.
- Design/test notes: Project store `internal/supplier-invoice-receiving.md`.

## AS-60 — Leftover fixes (21 Dec 2026) ✅ merged

- [#53](https://github.com/Abolila/estore-clothes-abolila-test/pull/53) merged → `main` `73c73b9`, tagged `stable-2026-12-21.2`.
- Phone admin menu scroll (`min-h-0` + reorder Reports/Media/stock alerts/Local AI), courier label resolution for stored English names, care attribute as select + locale labels, translations table/cards page-locale-first, Local AI/Product Image Studio honest offline UX (generate disabled; no invented keys).
- `IMAGE_AI_URL` is still unset on this host; only `IMAGE_AI_API_KEY` is bound — generation stays offline until a real service URL is configured.
- Local retest: phone menu 390px, Local AI offline, image studio disabled generate, Arabic care label, courier ar/he mapping, COD ar `ABL-20261221-T9O0`.
- Report: Project store `internal/leftover-fixes-2026-12-21.md`.

## AS-61 — Private republish leftover main (21 Dec 2026)

- Target: private `abolila-store` on current `main` (AS-60 leftovers + PR #56 local Postgres env; tag `stable-2026-12-21.2` on `73c73b9`).
- App stays **private**. Credential literals that blocked security review are fixed (PR #56). Latest re-propose: `awaitingUser: true` / `needs_confirm` on `235a354`; Auto-Publish skipped because another publish was still finishing.
- **Live is not new main yet.** Only remaining step: human Grok Build **Publish / Republish** on the app card (or [agent page](https://cursor.com/agents/bc-a4352004-03f2-5230-94fd-e57f76d138a8)), keep Private.
- Diagnosis: Project store `internal/publish-block-diagnosis.md`. Leftovers: `internal/leftover-fixes-2026-12-21.md`.

## Combined landing (21 Dec 2026)

- Merged in order: [#52](https://github.com/Abolila/estore-clothes-abolila-test/pull/52) at `7ab7c93`, [#51](https://github.com/Abolila/estore-clothes-abolila-test/pull/51) at `da15c1b`, [#50](https://github.com/Abolila/estore-clothes-abolila-test/pull/50) at `29baed5`.
- Conflict resolution kept the store fixes, the 390px admin layout, and the robots, sitemap, and locale titles.
- Local production rebuild after the merge: guest COD checkout in ar/en/he, order confirm and cancel, confirmation and tracking city/discount/tax, receipt amounts, settings save, staff denial, robots.txt, sitemap.xml, locale titles, and phone admin at 390px.
- Tested `main` `f2a5793` is tagged `stable-2026-12-21.1`.
- Live app `abolila-store` stays **private**. The private republish of `f2a5793` is waiting for owner confirmation. Until that confirm, the live app keeps its previous version.
- Report: Project store `internal/merge-publish-2026-12-21.md`.

## Store recheck fixes (20 Dec 2026) — PR #52

- PR [#52](https://github.com/Abolila/estore-clothes-abolila-test/pull/52) on `cursor/store-function-fixes-38a8`. Merged to `main` on 21 Dec 2026.
- Recheck of `main` `ec73d4e` did not test this PR. Local production rebuild of the branch rechecked items 1–13 and 25, then fixed the remaining store failures: account page, Local AI offline status, Lookbook labels, logout label, notification panel, manifest phone and COD columns, unencoded `+` confirmation, Hebrew search and product name, reports chart and order count, footer categories, dashboard customer count, repeated street, and order tax.
- Guest names stay as stored. COD checkout and locales `ar`, `en`, `he` stay in place.
- A Settings password change stays in force while `SEED_ADMIN_PASSWORD` is unchanged. The hash is rewritten only when that secret itself changes.
- Robots, sitemap, and locale titles stay with PR #50. Phone admin layout stays with PR #51.
- Report: Project store `internal/recheck-fixes.md`.

## Admin password hash sync (20 Dec 2026)

- App Secret `SEED_ADMIN_PASSWORD` is bound to the published app. Login still checks the stored bcrypt hash, so rotating the secret does not change live sign-in by itself.
- Safe path: publish and admin login rewrite only `admin@abolila-store.com` password hash from that secret when the secret itself changed. A password the admin changed in Settings stays in force until then. No full seed, no catalog or order wipe, email unchanged.
- Local check: changed password stayed in force; rotated secret updated the hash. Live hash updates only after this change is merged and the app is republished.

## Sales optimization (20 Dec 2026) — purchase path

- **PR #46** from `cursor/sales-optimization-5574` @ `be7a862` against `main` @ `9a5e9a1`. Not merged. Live app updates only after merge.
- Homepage has a visible search field. Sale, campaign, and offer-marquee links open the matching catalog filter. Coupon cards can copy the code.
- Outfit look totals add numeric prices. Look #1 on the default Women / Casual / Classic outfit is ₪703.00 (₪301 + ₪225 + ₪177).
- Arabic and Hebrew product titles, descriptions, specification values, demo color names, breadcrumb Home, and cart line names use the shopper locale. Sale discount labels follow the same locale.
- Demo photos: `demo-men-tshirt-003` and `demo-kids-tshirt-057` use a plain tee; `demo-shoes-boot-081` uses the boot photo.
- Cart shows the automatic discounts checkout applies, plus a delivery estimate. Mannequin look preview and cart angle preview stay unmounted on the purchase path. Photo search remains.
- Chat answers from store facts and real order tracking. WhatsApp uses the configured public number. Checkout accepts local `05…` phones. A repeated submit returns the order already created, including when the first submit took the last unit.
- Verified locally after `pnpm build` and `pnpm start`: store scripts before the journey file passed; `sales-optimization-journeys` **178 passed, 0 failed** after a server restart cleared the order rate limit. Arabic desktop and English mobile COD orders completed. `pnpm lint` still reports pre-existing problems (106).
- Report: Project store `docs/sales-optimization-report.md`. Media: `media/sales-optimization/`.

## AS-44 (20 Dec 2026) — 5s multi-angle look and cart preview

- Local 3D/orbit preview for chosen looks (outfit builder), cart angle orbit + 5s clip, and product photo turntable.
- Caps: **5 pieces** max (cart keeps the first five; looks keep the five primary slots) and **5 seconds** then stop. No paid APIs; local mannequin GLB + catalog photos.
- Rebased onto `main` @ `783166a` after PR #42 (local CLIP photo search), PR #43 (CLIP embed stability), and PR #44 (fashion UX first slice). Photo-search scripts, strings, CLIP model download, `visual-search-smoke`, and product-page fashion UX stay in place.
- i18n ar/en/he + RTL. Verified after rebase: `pnpm build`, `pnpm test:store` (includes preview-unit + visual-search), Playwright on localhost: look/cart/product en/ar/he, cart of 6 lines previews 5 pieces, photo upload still returns similar products.
- Try: `/en/outfit-builder` → Build my outfit; `/en/cart`; any `/en/products/[slug]`; `/en/search` photo upload.

## AS-45 (20 Dec 2026) — Fashion UX first slice

- Product page: size-aware color/size stock; sold-out sizes stay tappable for notify-me.
- Size guide: men/women/kids/bottoms/shoes, how-to-measure, kids labels `4Y`/`6Y`/`8Y`/`10Y`, shoe EU foot length, ar/en/he + RTL.
- Sticky mobile add-to-bag prompts for size; complete-the-look uses existing outfit slots.
- Notify-me: phone capture for a sold-out pair, admin list at `/admin/stock-alerts` with WhatsApp deep links. No paid SMS.
- Rebased on `main` after PR #42 and PR #43 (local CLIP photo search and embedding stability). Search/CLIP files were left untouched.
- Try: `/en/products/demo-men-tshirt-001` (XL sold out), `/en/products/demo-kids-tshirt-057`, `/en/products/demo-shoes-sneaker-075`, `/ar` and `/he`, `/en/admin/stock-alerts`.

## AS-43 (20 Dec 2026) — Local photo similarity search

- Search by photo: upload or camera on `/search` + header camera. Results are similar catalog products.
- Local CLIP ViT-B/32 vision ONNX (`clip-vit-b32-vision`, MIT). Inference is offline (`IMAGE_AI_OFFLINE`); no cloud API at query time.
- Download: `pnpm image-ai:models` (now includes CLIP) or `pnpm visual-search:model`. Seed: `pnpm visual-search:seed` (300 catalog embeddings).
- Storefront uses `onnxruntime-node` against the same weights; image-ai also exposes `POST /api/embed`.
- i18n ar/en/he + RTL. Verified: `pnpm build`, `pnpm test:store`, Playwright upload on en/ar/he.
- CLIP Node inference uses a single-thread sequential session and a mutex so the same photo always gets the same vector. Publish reseeds embeddings with `--force`.
- Try: `/en/search` → Upload photo; header camera → `/en/search?photo=1`.

## AS-39 (18 Dec 2026) — Missing local model weights ✅ merged

- **PR #40** merged → `main` @ `a455a16` / tag **`stable-2026-12-18.17`**
- Download: `pnpm image-ai:models -- --all` (pinned URLs + sha256 in `apps/image-ai/models/manifest.json`). ONNX stay gitignored.
- Weights: `u2net`, `realesrgan-x4plus-anime` (default active), `realesrgan-x4plus`, `realesr-animevideov3`.
- Enhance/upscale/enhanced-variation use Real-ESRGAN when present; rembg offline-only (`IMAGE_AI_OFFLINE=1`). Docker/Codespaces bake `--all`.
- Verified: offline smoke, `/health`, remove-bg/enhance/upscale API, `pnpm build` + `pnpm test:store`.
- Live: Auto-Publish on merge + explicit republish of `abolila-store` (private; confirm if prompted).

## AS-35 (18 Dec 2026) — Homepage campaigns showcase ✅ merged

- **PR #36** merged → `main` @ `6ca4984` / tag **`stable-2026-12-18.15`** (no required CI checks; local `pnpm build` + `pnpm test:store` green)
- Post-hero home: offers marquee, limited sale + countdown, active campaigns, coupon codes, marked-down deals (hero brand-first only)
- Live promos from DB + `ensure-promos` on publish; seed/config expanded; i18n ar/en/he
- How to see: open `/en`, `/ar`, or `/he` and scroll past the hero
- **Live republish:** may still need owner confirm in Grok Build Publish/Republish for `abolila-store`

## AS-36 (18 Dec 2026) — Local free AI models (offline) ✅ merged

- **PR #35** merged → `main` @ `088ab58` / tag **`stable-2026-12-18.14`** (rebased on #34 publish-safety first; no required CI in repo).
- Vendored weights under `apps/image-ai/models/` + `manifest.json` checksums; rembg uses **`u2net_custom`** local path (no runtime download when `IMAGE_AI_OFFLINE=1`).
- Update path: `pnpm image-ai:models [-- <id>]`, `image-ai:models:list|verify`, `image-ai:smoke`; docs in `docs/AI_MODELS.md`; admin `/admin/ai` shows update commands + offline/u2net status.
- Docker: image-ai service in `docker-compose.yml`; Dockerfile bakes u2net at build; Codespaces `setup.sh` runs model download.
- No paid cloud providers.

## AS-34 (18 Dec 2026) — 100-product catalog + filters ✅ merged

- Branch `cursor/catalog-100`: config-driven `demoProducts` (`DEMO_CATALOG_TARGET=100`), SVG `pnpm images:demo` (3 images × product), storefront/API/admin filters (style/material/fit/season/sale/stock + URL state), empty-state (no 500) when DB unreachable, publish seed with `ALLOW_DEMO_SEED` when catalog empty.
- Mix ≈ men 28 / women 28 / kids 18 / shoes 18 / accessories 8; attributes seeded on `ProductAttributeValue`.
- `pnpm test:store` green locally (deep-store: catalog ≥100, categories non-empty, 5 filter combos, ar/en/he `/products`, no max-update-depth).
- Still after merge: republish live + `ALLOW_DEMO_SEED` once if products=0; tag `stable-2026-12-18.N` on tested main.

## AS-32 (18 Dec 2026) — Navbar drawer contrast + dead clicks

- **Drawer:** dark monochrome panel (`bg-neutral-950`) with **white** link text; rendered as a sibling of `<header>` (not a `fixed` child under `backdrop-blur`/`filter`) so it is not clipped to the 64px bar.
- Keeps **AS-33** cart-loop / fonts / blur fix from `main`; adds drawer UX + plain `Link` header actions + hero `pointer-events-none`.
- Verified: `ui-ux-smoke`, `click-everything`, drawer AR white-on-black, desktop Products/Search/Cart navigate.
- Evidence: `/opt/cursor/artifacts/nav-before-*` + `nav-after-*`; store media `media/navbar-drawer-fix/`.

## AS-33 (18 Dec 2026) — Claude package v2 (dead clicks) ✅ merged

- **PR #28** merged → `main` @ `a36b7c7` / tag `stable-2026-12-18.9` (docs PR #30).
- Cart provider render-loop fix (header/nav dead clicks), fonts in `[locale]/layout` `<head>`, header `backdrop-blur` removed.
- Drawer white-on-dark contrast completed in **AS-32**.

## AS-27 (18 Dec 2026) — Claude live-store-fixes + Prompts 2–7

### PATH A (merged PR #26 → tag `stable-2026-12-18.7`)
- Claude bundle applied; schema/config/Lookbook/settlements on `main`; Prompt 1 green.

### Prompts 2–7 follow-up (`cursor/prompts-2-10-followup-58ba`)
- New suite scripts: `money-flow-e2e`, `contrast-audit`, `click-everything` — **pass** in `pnpm test:store`
- Money flow: tax/gift-wrap/server totals, COD track, admin→courier→cash→settlement, cancel restock
- Security smoke expanded; catalog i18n for category/search; partial `@ts-nocheck` removal
- Remaining: ~9 `@ts-nocheck`, admin 390px table scroll notes, real photos/Meta (owner secrets)

## AS-26 (18 Dec 2026) — build/test + store.config

- Verified on `main` @ `1d8ebda` at the time (later `38e3a8e` docs). Claude package was missing then; now applied in AS-27.
- App secrets: `SEED_ADMIN_PASSWORD` + `IMAGE_AI_API_KEY` **bound**. Real product photos still pending.

## Codespaces / local dev

- **Create:** https://github.com/codespaces/new?hide_repo_select=true&ref=main&repo=Abolila/estore-clothes-abolila-test
- **Setup:** `bash .devcontainer/setup.sh` or `pnpm init:store` (Postgres, `pnpm install`, `prisma generate`, schema apply, safe seed when the catalog is empty)
- **Run:** `pnpm dev` (safe cleanup, then store at port **3000** (`/ar`, `/en`, `/he`))
- **Reset shop data:** `CONFIRM_SHOP_RESET=YES-RESET-ABOLILA pnpm reset:shop` — not part of start

## Release tags

- `stable-2026-12-21.1` — merged store fixes, phone admin, and SEO on tested `main`
- `stable-2026-12-18.17` — AS-39 missing local Real-ESRGAN + u2net weights (PR #40)
- `stable-2026-12-18.16` — (prior stable on main)
- `stable-2026-12-18.14` — AS-36 local free AI models offline (PR #35)
- `stable-2026-12-18.13` — publish-safety / real photos follow-ups (see prior PRs)
- `stable-2026-12-18.12` — (prior stable on main)
- `stable-2026-12-18.11` — AS-34 100-product catalog + filters + category 404 fix (PR #31)
- `stable-2026-12-18.10` — AS-32 drawer white-on-dark + nav clicks (PR #29)
- `stable-2026-12-18.9` — AS-33 Claude v2 cart dead-click fix (PR #28)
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
- **Demo catalog seed:** 100 ACTIVE products from `store.config` (generator), local SVG images via `pnpm images:demo`, variants + attributes, ar/en/he, admins, zones, coupons/campaigns (`pnpm db:seed` / `db:seed:demo`)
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
