# ABOLILA STORE — Project Brief

## 1. Vision
A fast, secure, mobile-first online store for **ABOLILA STORE** selling clothing and shoes for
**Men, Women and Kids** (shirts, T-shirts, pants, jeans, dresses, jackets, abayas, shoes, sneakers,
sandals, accessories…). Trilingual: **Arabic (default, RTL)**, **Hebrew (RTL)** and **English (LTR)**.
Delivery coverage: **West Bank**, **Jerusalem** and **inside Israel**, each with its own zones, fees, delivery times and courier.
No online payment in v1: all orders are **Cash on Delivery (COD)**. Every confirmed order produces
an **invoice** and a **delivery order** (printable delivery note for the courier).

## 2. Users & Roles
| Role | Can do |
|------|--------|
| Guest | Browse, search, add to cart, place order with name + phone + address (no account) |
| Customer | Everything a guest can + account, saved addresses, order history, wishlist, re-order |
| Staff | Admin panel: manage orders, delivery orders, products, stock (no settings/users) |
| Admin | Everything: settings, staff users, delivery zones, coupons, reports, audit log |

## 3. Storefront (customer side)
- Home: hero banners (managed from admin), featured / new arrivals / best sellers, shop by Men / Women / Kids.
- Category pages with filters: gender, category, size, color, price range, brand, in-stock; sorting.
- Search with **Arabic normalization** (أ/إ/آ→ا, ة→ه, ى→ي, remove tashkeel) + English.
- Product page: image gallery (zoom, swipe on mobile), name, price, compare-at price (discount badge),
  **variant picker (size × color)** with per-variant stock, size guide, full specifications
  (material, fit, care instructions, origin, season, SKU), description AR/EN, related products.
- Cart: works for guests (cookie) and customers (DB); merges on login; stock re-checked on checkout.
- Checkout (COD): name, phone (validated), city / delivery zone (fee auto-calculated), address, notes,
  optional coupon. Order summary → place order → confirmation page with order number.
- Order tracking page: by order number + phone (no login needed).
- Customer account: profile, addresses, orders + status timeline, download invoice PDF, wishlist.
- Language switcher (عربي / עברית / English) keeps the user on the same page; auto-detect from browser on first visit; currency **ILS (₪)** for all regions.
- Checkout asks for **delivery region first** (West Bank / Jerusalem / Inside Israel), then city from that region's list; fee + estimated days shown immediately.
- Phone validation accepts Palestinian (+970 / 05X) and Israeli (+972 / 05X) mobile numbers; stored in E.164 format.

## 4. Admin Panel (`/admin`)
- **Dashboard**: today's orders, revenue (delivered), pending orders, low-stock alerts.
- **Products**: create/edit/archive; bilingual fields; category; brand; tags; specifications;
  variants (size, color, SKU, price, stock); multiple images (drag & drop upload, reorder, set main image);
  **"Enhance image" button** (AI: background removal → clean white/studio background + upscale/sharpen).
  Bulk import/export CSV.
- **Categories**: tree (Men → Shirts …), bilingual names, image, sort order.
- **Orders**: list with filters (status, date, zone, phone), detail view, status workflow:
  `PENDING → CONFIRMED → PREPARING → OUT_FOR_DELIVERY → DELIVERED` (+ `CANCELLED`, `RETURNED`).
  Stock is reserved on CONFIRMED and restored on CANCELLED/RETURNED. Status change history kept.
- **Delivery orders**: generated from a confirmed order; courier chosen automatically from the region (editable); courier name/phone or company, COD amount
  to collect, delivery zone; **printable delivery note (PDF, A5/thermal-friendly)** with barcode/QR of order number; note language follows the courier (Arabic or Hebrew).
- **Invoices**: sequential invoice numbers (e.g. `ABL-2026-000123`), PDF in AR/HE/EN (customer's language) with store logo;
  tax settings configurable per region (VAT rate, prices shown incl./excl. VAT, tax ID on invoice) — rates are set by the owner, never hard-coded.
- **Delivery regions & zones**: 3 regions (West Bank, Jerusalem, Inside Israel) → cities/areas, each with fee, estimated days,
  minimum order for free delivery, assigned courier company, COD on/off, and active flag. Cities have names in AR/HE/EN.
- **Coupons**: % or fixed, min order, expiry, usage limit.
- **Banners / content**: home banners, store info, contact, WhatsApp number, policies pages.
- **Reports**: sales by day/week/month, by category, by product, top sellers, orders by status,
  orders and revenue by region and zone, delivery time per courier, cancellation/return rate, low stock / out of stock, customers (new vs returning).
  Date-range filter + CSV/Excel export.
- **Users & roles** (Admin only), **Audit log** of admin actions (who changed what, when).
- **Notifications**: email (and optional WhatsApp link) to admin on new order.

## 5. Tech Stack (decided)
| Layer | Choice | Why |
|-------|--------|-----|
| App | **Next.js (latest stable, App Router) + TypeScript** | One codebase for storefront + admin + API, SSR = fast + SEO |
| UI | Tailwind CSS (logical properties for RTL) + shadcn/ui | Mobile-first, RTL works cleanly |
| i18n | next-intl, routes `/ar/...`, `/he/...`, `/en/...`; `dir="rtl"` for Arabic and Hebrew | Proper trilingual SEO (hreflang ar/he/en) |
| DB | PostgreSQL 16 + Prisma ORM | Reliable, typed, migrations |
| Auth | Auth.js (credentials: phone/email + password, argon2 hashing), role-based access | Secure sessions |
| Validation | Zod on every input (server side) | Security + clean errors |
| Images | sharp: resize, WebP/AVIF, multiple sizes; storage local in dev, S3-compatible (Cloudflare R2 / MinIO) in prod | Fast pages |
| Image AI | Separate **Python FastAPI service `image-ai`**: `rembg` (background removal) + Real-ESRGAN (upscale), CPU-capable | Isolated, optional, replaceable by an API later |
| PDF | @react-pdf/renderer (Arabic font: Cairo / Noto Naskh) | Invoices + delivery notes |
| Charts | Recharts | Reports |
| Tests | Vitest (unit) + Playwright (e2e, mobile viewport, AR + EN) | QA gate |
| Run | Docker Compose: `web`, `db`, `image-ai` | Same on every machine |

## 6. Data Model (core entities)
User(role), Address, Category(parentId, nameAr, nameEn, slug), Brand,
Product(nameAr/He/En, descAr/He/En, gender, categoryId, brandId, specs JSON, status, slug),
ProductVariant(size, color, sku, price, compareAtPrice, stock), ProductImage(url, sizes, sortOrder, isEnhanced, originalUrl),
Cart, CartItem, Wishlist, Order(orderNumber, status, customer snapshot, zone, deliveryFee, subtotal, discount, total, paymentMethod=COD),
OrderItem(snapshot of name/size/color/price), OrderStatusHistory, DeliveryRegion(nameAr/He/En), DeliveryZone(regionId, city names AR/HE/EN, fee, etaDays, courierId), Courier, TaxSetting(regionId), DeliveryOrder(courier, codAmount, status),
Invoice(number, pdfUrl), Coupon, Banner, Setting, AuditLog.

## 7. Non-functional Requirements
- **Security**: OWASP Top 10; RBAC checked server-side on every admin action; argon2 passwords;
  rate limiting on login/checkout/order-tracking; CSRF protection; strict security headers + CSP;
  file upload validation (real MIME sniffing, max 10 MB, images only, re-encoded by sharp);
  no secrets in git (`.env` + `.env.example`); prices/stock always recalculated server-side;
  audit log for admin actions; dependency audit in CI.
- **Performance**: Lighthouse mobile ≥ 90; images lazy-loaded & responsive; DB indexes on slugs, status, dates.
- **Mobile-first**: every page designed at 375px first; bottom nav / sticky "Add to cart" on mobile.
- **Accessibility**: semantic HTML, labels, contrast AA.
- **SEO**: localized metadata, sitemap, hreflang ar/he/en, product structured data (schema.org Product).

## 7b. AI Media (Phase 8)
- **AI Studio** in admin: generate catalog/lifestyle images in 6 styles from the real product photo (see docs/ai-media-prompts.md).
- **Videos**: hero banner video, 360° spin, before/after, weekly collection and shoe-step reels for social media.
- **Storefront motion**: hero slideshow, background video, shimmer loading, hover effects; respects reduced-motion.
- Everything generated goes to an approval queue; originals are never overwritten; provider is swappable with a monthly budget cap.

## 8. Out of scope (v1) — planned for v2
Online payment (Visa/PalPay/Jawwal Pay), courier API integration, mobile app, loyalty points, multi-branch stock.

## 9. Design System (from the approved design canvas)
**Palette** (monochrome: black, white, gray)
| Token | Hex | Use |
|-------|-----|-----|
| primary / ink | #111111 | text, buttons, CTAs, header bar, footer, admin sidebar |
| primary-hover | #333333 | hover |
| surface | #FFFFFF | cards, CTA on dark backgrounds |
| ground | #FAFAFA | page background |
| tint | #F0F0F0 | badges, icon circles, tabs |
| placeholder | #EDEDED | image placeholders |
| border | #E5E5E5 (cards) · #D6D6D6 (inputs) | borders |
| muted | #5C5C5C | secondary text (AA on #FAFAFA) |
| on-dark muted | #BDBDBD / #D4D4D4 | secondary text on black |
| category tints | #ECECEC · #E4E4E4 · #EFEFEF · #E8E8E8 | category tiles (gray steps) |
| status (admin only) | blue/green/amber/purple/red pills | order statuses and low stock stay colored for fast scanning |
Product photos and color swatches carry all the color; the UI stays neutral.

**Golden ratio (φ = 1.618)**
- Spacing scale (Fibonacci): 5, 8, 13, 21, 34, 55, 89 px.
- Type scale: 13 / 16 (body) / 21 / 26 / 34 / 42 / 55 (desktop hero).
- Radius: 8 (small), 13 (cards, inputs), 21 (large panels), 999 (pills).
- Layout splits 61.8% / 38.2% (hero image vs text, main vs side panels).
- Product images `aspect-ratio: 1 / 1.618`; category tiles `1 / 1.272` (√φ).

**Motion & feel**: transitions 250 ms ease on color/border/shadow; cards lift 4px with soft shadow on hover;
visible focus ring (2px #111111); `scroll-behavior: smooth`; touch targets ≥ 44px; respect `prefers-reduced-motion`.
**Fonts**: IBM Plex Sans Arabic (Arabic + English) and IBM Plex Sans Hebrew (Hebrew), same weights 400/500/600/700, so all three languages look like one family.
