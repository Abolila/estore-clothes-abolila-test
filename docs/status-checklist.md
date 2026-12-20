# Full Status Checklist — everything requested (2026-12-18)

Legend: ✅ done + checked here · 🟡 done in code, NOT tested (needs DB: run `pnpm build && pnpm test:store`) · ◐ partial · ❌ not done

## A. Original requirements (from the chat)
| # | Request | Status | Note |
|---|---|---|---|
| 1 | Men / women / kids / shoes catalog, specs per product | 🟡 | Product, Variant, Category, AttributeTemplate/Field/Value models + APIs exist |
| 2 | Guest checkout + registered customers | 🟡 ◐ | `auth/register/login/me` exist; no customer address book / order history page |
| 3 | COD only, no online payment | ✅ | no Stripe/PayPal/Visa strings in `src`; FAQ fixed |
| 4 | Order → delivery request | 🟡 | `orders`, `store/checkout`, assign-courier, cash-collection, status |
| 5 | Admin: add products, images, variants | 🟡 | products CRUD, duplicate, image select/variations |
| 6 | Admin reports | ❌ | page = "coming soon" |
| 7 | AI image enhancement | ◐ | local offline rembg/Pillow ± Real-ESRGAN (`IMAGE_AI_OFFLINE=1`, `pnpm image-ai:models`); photo search uses local CLIP ONNX; no generative approval queue |
| 8 | Arabic / English / Hebrew, RTL | ✅ | 361 keys parity; ~100 hardcoded `locale==="ar"` strings remain in code |
| 9 | Cart + invoice | 🟡 | cart validate, order print page; invoice PDF not verified |
| 10 | Mobile, fast, secure | ◐ | 390px overflow fixed (home/info pages); full mobile pass of DB pages not done; security suite exists, not run |
| 11 | Monochrome + golden-ratio design | ◐ | home + header + badges done; cart/checkout/PDP/QuickView/admin still have decorative colors |
| 12 | Delivery West Bank / Jerusalem / Inside Israel | ◐ | zones, cities, rules, quote API, fees; **no per-region tax**, no courier model |
| 13 | Colorful→ black/white/gray vivid imagery, AI-style images, animation | ◐ | brand hero, 3 scenes, marquee, tiles (SVG placeholders); **no real photos/videos, no Lookbook page** |
| 14 | Link WhatsApp/Instagram/Facebook/TikTok, auto-posts, ads | ❌ | only `NEXT_PUBLIC_WHATSAPP_NUMBER`; 2 social links are `href="#"` |
| 15 | Real-time realism (no fake data) | ✅ | fake viewers/sold/purchase popup removed |

## B. Repo-fix request (live store)
| Item | Status |
|---|---|
| Pages rendering as bare HTML (no header/footer) | ✅ moved into `(store)` |
| Tailwind turbopack wiring present | ✅ (not changed) |
| Home theme/brand hero | ✅ |
| Black-on-black / unreadable text | ✅ on audited pages (home, cart, checkout shell, info, login); ❌ not audited: product, category, wishlist, returns, admin pages (need DB) |
| Every button works | ◐ header, language switcher, drawer, home CTAs verified; DB flows not |
| `pnpm build` | ❌ not run (Prisma engines blocked here) |
| `pnpm test:store` | ❌ not run |
| Next 16 async params (admin) | ✅ tsc clean |
| Docs: runbook, design system, screen guide, ideas, matrix, tracker, test-report | ✅ |
| Open PR to main | ❌ GitHub not linked (patch/bundle/zip delivered) |
| Stable tag `stable-YYYY-MM-DD.N` | ❌ Cursor, after tests |
| Codespace / free online run | ❌ I can't launch; link + steps in runbook §8 |

## C. APIs
✅🟡 exist: activity, admin/{ai,campaigns,delivery-zones,discount-matrix,products images,translations(+import/export)}, attribute-templates, auth/*, cart/validate, categories, coupons/validate, orders(+track/status/assign-courier/cash-collection), outfit/suggest, product-attributes, products(+duplicate/slug), store/{checkout/discounts,delivery-quote,delivery-zones,settings/public}, translations.
❌ stubs returning 501: `delivery-companies` (+[id]), `settlements`.
❌ missing entirely: customers/addresses, wishlist (client-only localStorage), returns, reports/analytics, inventory/stock movements, reviews, media/video, social posting, notifications (WhatsApp/SMS), invoice PDF.

## D. Data models
✅ present: User, Product(+Translation, Variant, Image), Category(+Translation), Order, OrderItem, DeliveryZone/City/AddressRule, Coupon(+Usage), AutoDiscount, PromotionCampaign, DiscountMatrixRule, OrderDiscountLine, SaleEvent, GiftOption, AttributeTemplate/Field/Value, Translation, Settings/StoreSetting, AuditLog, ActivityLog.
❌ missing: DeliveryCompany/Courier, Settlement, Address (customer), Return/RMA, Review, StockMovement, MediaAsset (AI image/video + approval status + prompt/seed), SocialPost, Tax rule per region.

## E. Ideas from the chat — status
| Idea | Status |
|---|---|
| Multi-agent workflow + backlog automation | ✅ docs (`phase-a-kit/`, runbook); not wired into repo `.claude/` |
| Golden-ratio, smooth UI | ◐ home only |
| Hebrew + Israel/Jerusalem delivery | ◐ see A12 |
| AI media styles + videos + approval queue | ❌ prompts documented only |
| Lookbook page | ❌ |
| Social auto-post + ads | ❌ (plan in `enhancement-ideas.md`) |
| n8n / pixels / Conversions API | ❌ |

## F. Do next (priority)
1. Run `pnpm build && pnpm test:store` in Codespace/Cursor; fix what fails. 2. Visual/contrast pass on DB pages + monochrome cart/checkout/PDP. 3. Per-region tax + DeliveryCompany/Settlement models + remove 501. 4. Admin reports/customers/inventory. 5. Real photos; Lookbook; MediaAsset + approval queue. 6. Social/WhatsApp notifications. 7. Remove hardcoded locale strings, dead code, lint errors.


---
## UPDATE (later on 2026-12-18) — implemented by Claude, all **untested against a database**
✅ code written + `tsc` clean + i18n parity (384 keys): schema sync (DeliveryCompany, OrderStatusHistory, OrderCashCollection, Settlement, StockLog, CustomerAddress, ReturnRequest, MediaAsset, SocialPost, regional `taxRate`), per-region tax in checkout + order, delivery-companies CRUD, settlements, reports, customers, inventory (+stock logs), returns (public form + admin), media approval queue, social posts (approve -> publish via Meta Graph, env tokens), Lookbook page, footer social/WhatsApp from config, config-driven home/demo data (`src/config/store.config.ts`), 55 generated local images, idempotent demo seed, order-status/cancel/audit bug fixes, PDP/category/search crash fixes, duplicate-product rewrite.
### PATH A verify (Cursor, 18 Dec 2026) — Prompt 1 **done** (PR #26 / `stable-2026-12-18.7`)
✅ `prisma db push` + `db:seed` + `images:demo` + `db:seed:demo` + `pnpm build` + `pnpm test:store` green.

### Prompts 2–7 follow-up (Cursor, same day)
✅ Prompt 2 money-flow E2E script + suite green (tax/gift-wrap/tamper/status/courier/cash/settlement/cancel restock).
✅ Prompt 3 `contrast-audit.mjs` (hard gate pass; soft notes for small targets / admin table scroll).
✅ Prompt 4 `click-everything.mjs` (34 screens, 0 issues).
◐ Prompt 5: removed 2 `@ts-nocheck` files; ~9 remain.
◐ Prompt 6: catalog category/search strings i18n’d; broader sweep remains.
◐ Prompt 7: expanded security-api-smoke negatives + `LOGIN_RATE_LIMIT_MAX`.
❌ still open: remaining `@ts-nocheck`/lint, full i18n sweep, real photos + Meta/WhatsApp (8–9), customer account pages, invoice PDF.
Prompts: `docs/CURSOR_PROMPTS.md`.
