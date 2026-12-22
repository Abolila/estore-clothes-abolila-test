# AboLila current-state audit

Date: 22 Dec 2026. Repo: `Abolila/estore-clothes-abolila-test`. Runtime inspection used local `main` at `c90f1cb`. After that check, `main` moved to `409f119` with supplier invoice receiving (PR #59), then to `3d7d465` with cleanup and init scripts (PR #60). Homepage, header, checkout, and product-detail files were unchanged in those updates. Receiving was not re-run on this host.

This is Phase 1 only. The storefront was not redesigned. Later phases were not started. Cash on delivery stays the only payment method. Brand names: Arabic **أبوليلى**, English **AboLila**, Hebrew **אבוליילי**. Chrome stays black, white, and gray.

Runtime truth is a local production build: `pnpm build` then `pnpm start` on port 3000, against a local PostgreSQL database seeded with 100 ACTIVE products and demo orders. `next dev` on this host did not hydrate, so homepage and cart claims below come from the production server. The live site was not opened or changed.

Homepage concept: Project store `internal/homepage-concept.png`.

## Existing functionality

The repository is a Next.js 16.5.3 App Router store with React 19.3.1, Prisma 5.22, and PostgreSQL.

Storefront routes under `src/app/[locale]/(store)/` cover home, products, category, product detail, search, cart, checkout, orders, outfit builder, lookbook, wishlist, account, and returns. Locales are `ar`, `en`, and `he`. Arabic and Hebrew render RTL.

Live chrome is `StoreHeader`: white sticky bar, brand, Home / Products / Orders / Outfit Builder / Lookbook, search, language, wishlist, account, and bag. Mobile uses a drawer. Footer, chat widget, and size advisor are mounted.

Catalog data includes products, translations, images, variants, attributes, categories, sales, campaigns, coupons, delivery zones, and COD orders. Public lists filter `status: ACTIVE`.

On current `main` `409f119`, admin also has supplier invoice receiving at `/[locale]/admin/receiving`. The page uses `AdminPageGate` with `inventory.view`. That screen is code on `main` now. This audit did not operate it.

Checkout posts to `/api/orders` with `paymentMethod: "COD"`. Prices are read from the database. Stock decrement for a normal checkout runs in a transaction.

Admin lives under `/[locale]/admin`. Session is a JWT in the `auth-token` cookie. Roles stored in the database are `CUSTOMER`, `STAFF`, and `ADMIN`. Most mutating APIs call `requirePermission`.

Also present in the tree:

- Local CLIP visual search and a search-page photo upload panel.
- An optional image-AI sidecar under `apps/image-ai/`.
- Outfit builder with local suggestion scoring and photo turntables.
- Source for a 3D look preview and a cart angle preview.
- Homepage promo blocks for marquee, sale, campaigns, coupons, and deals.
- Seed photos under `public/images/products/real/` (48 JPGs) plus many SVG placeholders.
- Script tests under `scripts/`. There is no Jest or Vitest suite and no `test` script. `test:store` chains unit and browser scripts.

## Working functionality

These were confirmed on the local production server unless noted as code-only.

Homepage in Arabic, English, and Hebrew, desktop 1280 and mobile 390:

- HTTP 200, correct brand name, correct `dir`, no horizontal overflow.
- Product cards become visible after hydration.
- Hebrew mobile drawer opens and lists the store links, categories, account, wishlist, search, photo search, and cart.

Shopping path:

- Header search for `hoodie` opened `/en/search?q=hoodie` and returned 10 results, with photo-search controls on the page.
- Women category listed 28 products.
- Studio Tee product page showed colors, sizes, a sold-out XL, and a size chart.
- After size M and a color were selected, the main button read `Add to Cart - ₪82.00`. That click stored Studio Tee casual, size M, color White. The cart and checkout summary then showed that tee.
- Checkout showed cash on delivery, the season-edit sale discount, and a free-shipping remainder. No order was placed in this finishing pass. Seeded demo orders already existed from setup.
- Complete the Look has separate `Add to Cart` buttons that add the suggested item, which is why a generic first-button click can land a different product in the cart.

Other working paths:

- Outfit builder loaded and stated that suggestions are not a virtual try-on.
- Visual search GET reported the CLIP model present and 300 embeddings. `scripts/visual-search-smoke.mjs` uploaded `tshirt-1.jpg` and received 24 products.
- Unauthenticated `/en/admin` redirected to login. Unauthenticated `/api/orders` returned 401.
- Admin login returned ADMIN, and `/api/orders` then returned 200.
- Staff login returned STAFF. `/api/orders` returned 403. The orders list showed Access denied.
- Unit scripts passed: permissions, preview math, visual-search helpers, and sales-optimization helpers.

## Broken functionality

- The homepage does not match the owner concept. See the homepage section.
- `Shop now` on the homepage goes to `/category/men`, not a general collection or the concept campaign destination.
- Bestsellers can include an out-of-stock product. The English desktop row showed an Out of Stock badge on one card.
- Several product photos are tightly cropped, so the garment is hard to read as a fashion photo.
- Staff without `orders.view` can still open an order detail page and its print page. The orders list correctly denies staff. The detail and print pages do not.
- A product set to DRAFT disappeared from the public product list, and the same slug still rendered on the product page and on `GET /api/products/slug/[slug]` with its variants. The product was restored to ACTIVE after the check.
- `GET /api/product-attributes` returned attributes with no session.
- Product create stores a product and translations and does not create variants, so a newly created product has nothing sellable until variants exist in the database.
- Checkout does not require a positive integer quantity, and it does not require the product to be ACTIVE. Those gaps are in `src/app/api/orders/route.ts`. This audit did not send a crafted checkout.
- A duplicate checkout inside the short resubmit window returns the stored order object.
- Delivery quote returns a zero fee when no zone matches.
- Inventory adjust checks stock, then increments, without making the floor check part of the same update.
- Register accepts a password with no minimum length, does not normalize email case, and reports when an email already exists. Login lowercases the email.
- `next dev` on this host served the homepage without client hydration: language controls did nothing and product cards stayed at the motion start opacity. Production start hydrated.

## Incomplete functionality

- Customer account is a set of links. There is no customer order history or address book on that page.
- Admin translation edits are stored for admin APIs. Storefront `next-intl` still reads `messages/{locale}.json` only.
- Outfit builder is mounted. `LookPreview3D`, `LookPreviewLoader`, and `CartAnglePreview` are not imported by any page. The outfit page still shows the leftover label `ABOLILA`.
- Photo search works locally with the CLIP vision file and seeded embeddings. The image-AI service was not running and `IMAGE_AI_URL` was unset. On this host, `u2net.onnx` was absent, so receiving count proposals would stay offline here even though current `main` expects that model when it is installed. Admin image generation stays offline.
- Marketing admin covers campaigns and the discount matrix. There is no coupon or sale-event admin screen.
- `?campaign=` and `?sale=` on the products page can show a banner name from config. They do not filter the catalog to that campaign or sale.
- Bestsellers render only when qualifying orders exist. A store with no such orders hides the row.
- Category cards omit accessories, and the desktop header has no Women / Men / Kids / Shoes / Offers links. The mobile drawer does list the four categories.
- Stock alerts store a phone number. Nothing sends the notice.
- Permission roles in the matrix include SUPER_ADMIN, MANAGER, WAREHOUSE, SUPPORT, and DEVELOPER. The database enum can store only CUSTOMER, STAFF, and ADMIN. ADMIN is treated as full access. STAFF is the limited panel role.
- Product photography is shape-level demo stills reused across products, not per-SKU shoots.
- There is no Prisma migration history.

## Duplicate functionality

| In use | Leftover |
| --- | --- |
| `src/components/store/StoreHeader.tsx` | `src/components/layout/Header.tsx` |
| Inline cart count in the store header | `cart-badge.tsx` and `layout/CartBadge.tsx` |
| Store layout footer | `src/components/layout/Footer.tsx` |
| `language-switcher.tsx` | `layout/LocaleSwitcher.tsx` |
| Locale `NextIntlClientProvider` | `layout/IntlProvider.tsx` |
| Homepage hero in `page.tsx` | `promotional/HeroBanner.tsx` |
| Header search, `HomeSearch`, search page | `SearchModal.tsx`, `SmartSearch.tsx` |
| Admin translations | `admin/(protected)/translations` and `settings/translations` |
| `src/lib/prisma.ts` and `src/lib/db.ts` | Two Prisma client modules |
| `StoreSetting` for store config | `Settings` for the JWT secret and leftover seed keys |

Also unused by current pages: `HomeRecentlyViewed`, the default `ProductRecommendations` export, `src/lib/hooks/*`, `src/lib/image-ai.ts`, `/api/cart/validate`, and `/api/categories`. `fuse.js` is a dependency with no `src` import.

## Slow or unnecessary functionality

- Every catalog card is a client component with a Framer Motion entrance that starts at opacity 0. If hydration fails, the grid stays blank.
- The homepage hero uses raw image tags and three SVG scenes, and it also repeats the search field already present in the header.
- Homepage order puts a long promo stack in front of categories and products: marquee, sale countdown, campaigns, coupons, and deals.
- Visual search ranks embeddings in process memory. A cold index can embed the catalog on the search path.
- `three` is installed for the unmounted 3D preview.
- Chat loads public settings on store layout mount.
- `pnpm build` also runs `scripts/publish-db-setup.mjs`, which can reseed demo data when that script decides setup is allowed. Local audit setup used that path. It is a heavy side effect for a production build.
- The product page offers a 5-second preview. That control is separate from any later animation studio.

## Security concerns

Recorded at the level needed to plan fixes. This audit does not include exploit steps.

- Draft or archived products can be read by slug on the product page and the public slug API. Attribute GET is also public and does not require ACTIVE.
- Checkout trusts client quantities and does not require ACTIVE, so a known variant id is enough to attempt an order for a hidden product, and an invalid quantity is not rejected by a dedicated check.
- The duplicate-order response returns the full stored order.
- Staff can open order detail, print, and the delivery manifest print page. Those pages can include customer delivery details. The admin layout only checks that the user may enter the panel.
- Several admin pages query the database before `AdminPageGate`. The orders list still hides its table from staff. Order detail and print skip the gate entirely. `products/new` has no page gate; the layout still requires a panel session.
- Middleware sets locale only. API and admin protection is per route.
- Rate limits are in memory and key off a forwarded IP header.
- Login, register, and guest order posts rely on `sameSite: lax` cookies. There is no separate CSRF token.
- Discount preview and coupon validate can be given client prices. The order path reprices from the database.
- In production the auth cookie is `Secure`, which is correct for HTTPS and means a plain HTTP local production server will not keep the session in clients that refuse Secure cookies on HTTP.
- No `.env` file is tracked. Seed passwords come from environment variables. This audit does not record those values.

## Database limitations

- There is no `prisma/migrations` folder. Setup and `publish-db-setup` use `prisma db push`. Deploy scripts that call `prisma migrate deploy` do not match this workflow.
- `User.role` cannot store the extra roles named in the permission matrix.
- `Order.shippingAddress` is JSON, with parallel city, area, and zone columns that can drift.
- Several relations are plain ids without foreign keys, including delivery zone, gift option, and some audit actor fields.
- Deleting a product that already appears on an order fails because order items restrict variant deletion.
- Status-like fields such as payment, return, refund, settlement, and media status are free strings.
- Coupon and sale targeting uses arrays rather than relations.
- Visual embeddings are `Float[]` and are searched in the app process. There is no pgvector index.
- Money is `Decimal` in PostgreSQL and is converted to JavaScript numbers in API totals.
- Checkout stock decrement is transactional. Admin stock adjust is not atomic with its floor check.
- Seed is destructive when it is allowed to run: it deletes catalog and order rows before rewriting them.

## Missing functionality

- Homepage that matches the concept: dark compact header, department nav, fashion photo hero, New Season, photo category cards in Women / Men / Kids / Shoes order, and a best-seller row of real product photos with price, size, and quick add.
- Offers as a header department.
- Variant, size, color, SKU, and opening-stock create and edit in admin.
- Server checks that checkout quantity is a positive integer and that the product is ACTIVE.
- Page gates on order detail, order print, and manifest print.
- Public product reads that hide DRAFT and ARCHIVED.
- Prisma migrations.
- Customer order history.
- Storefront use of admin translation overrides.
- Mounted 3D or cart angle preview, if that preview is still wanted.
- A running image-AI service and the background-removal model, if image generation is wanted.
- Coupon and sale-event admin.
- An animation studio. The owner placed that after the first product phases, as a separate optional local service that can be turned off.

## Recommended architecture

Keep one Next.js app for the storefront and admin, with PostgreSQL as the system of record.

- Add Prisma migrations and stop using `db push` as the release path.
- Make public catalog reads share one published-product filter, including product detail, slug API, attributes, and checkout.
- Give admin pages the same permission gate the list pages already use, and keep customer delivery details behind `orders.view`.
- Treat variants and stock as first-class admin data. Checkout, cart, and inventory should all use the same stock rules, with atomic updates.
- Keep promotions in the database, and let campaign links filter the catalog.
- Keep CLIP photo search local. Keep image generation behind an explicit service URL and an off switch.
- Leave the animation studio out of the storefront process. If it is added later, it should be optional, local, open source, and easy to disable. If a generated clip costs too much memory, leave it off or keep the clip to about 3 seconds.
- Continue to take payment only as cash on delivery.

## Homepage findings versus the concept image

The local production homepage works as a multilingual store home. It is not the concept homepage.

Checked on Arabic, English, and Hebrew, desktop and mobile. Brand names were correct. Layout direction was correct. No horizontal overflow was measured.

| Concept | Current homepage |
| --- | --- |
| Compact dark header | White header |
| أبوليلى as the mark | Brand name is present, in the current header style |
| WOMEN MEN KIDS SHOES OFFERS | Home, Products, Orders, Outfit Builder, Lookbook. Categories appear in the mobile drawer only |
| Search, language, bag | Present |
| Full-bleed fashion photograph | Illustrated SVG scene `/images/hero/scene-studio.svg` |
| New Season and Shop Now | Eyebrow is Season collection. Primary action is Shop the collection. Shop now opens the men category |
| Shop by category photo cards, Women then Men then Kids then Shoes | SVG garment drawings. Order is Men, Women, Kids, Shoes. Copy also mentions accessories. The row sits below the promo stack |
| Best sellers with real product photos, prices, sizes, quick add | A Bestsellers section appears when orders exist. Photos are real demo stills. The row is a standard product grid, and one visible bestseller was out of stock |

Also on the current homepage, and absent from the concept: hero search, sale countdown, campaigns, coupons, deals, featured picks, new arrivals, lookbook band, and the why-us cards.

What the current homepage already does well: it loads, it localizes, the brand is visible, search works, category links work, and product photos appear in the later rows.

What is missing versus the concept: the dark department header, the fashion campaign hero, photo category cards in the concept order, and a best-seller row that matches the concept treatment.

What is broken on that comparison: the hero art and category art are illustrations, Shop now goes to men, and the first screen is a store introduction plus promotions rather than the campaign the concept shows.

## Recommended order for later phases

Do not start these in this audit.

1. Campaign homepage: match the concept header, hero, category cards, and best-seller row, while keeping Arabic, English, Hebrew, and cash on delivery.
2. Product experience: product page, size and color, cart accuracy, and hiding unpublished products.
3. Smart inventory: variant admin, atomic stock changes, and checkout stock rules.
4. Security and data follow-through that those three phases depend on: checkout validation, admin page gates, and Prisma migrations.
5. Animation studio later, as a separate optional service. Prefer open source and local. It must be possible to disable. If video generation affects website memory, leave it off or use a clip of about 3 seconds.

## What this audit did not do

- No homepage redesign and no later-phase implementation.
- No publish, and no change to the live site.
- No new customer order was submitted in the finishing pass. Checkout was opened with Studio Tee in the cart and left unsent.
- The full `test:store` browser chain was not rerun end to end. The unit scripts and the visual-search smoke script were run, and the homepage, search, category, product, cart, checkout, outfit, photo search, and admin gate paths above were exercised directly.
