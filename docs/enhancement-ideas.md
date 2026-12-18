# Enhancement Ideas (from the planning chat) — ordered by phase

## Phase 1 — Finish the core (highest value)
- **Per-region delivery:** West Bank / Jerusalem / Inside Israel with their own fee, ETA, and **tax/VAT rules** (schema already has `DeliveryZone`/`DeliveryCity`/`DeliveryAddressRule`; per-region tax is not implemented).
- **Couriers & settlements:** replace the 501 stubs for delivery-companies and settlements; cash-collection reconciliation per courier.
- **Admin Customers / Inventory / Reports** pages (currently "coming soon").
- **Real imagery:** replace SVG placeholders in `public/images/` with real product/AI photos.
- Replace `href="#"` social links with real URLs.

## Phase 2 — AI media (admin approval queue, nothing auto-published)
- Image styles + video types in `docs/ai-media-prompts.md` (white studio, ghost mannequin, old-city arches, flat lay, shoe on stone, kids in park; hero loop, 360° spin, before/after, weekly collection, shoe step).
- Store prompt, model, seed and source image per output; provider behind one adapter; monthly budget cap.
- **Lookbook** page with these styles and short looping videos (autoplay muted, reduced-motion aware).

## Phase 3 — Marketing & social (with approval, not blind auto-posting)
- WhatsApp Business Cloud API for order notifications and "click to chat".
- Instagram/Facebook publishing via Meta Graph API (Business/Creator account + Page + App Review; ~100 API posts / 24 h limit).
- TikTok Content Posting API (unaudited apps can only post privately until audited).
- Scheduled weekly post generated from "new arrivals" → admin approves → posts. Candidate workflow engine: n8n.
- Meta Pixel / TikTok Pixel + Conversions API; ad campaigns started manually from the ad platforms first.

## Phase 4 — Quality & hygiene
- Remove remaining `locale === "ar"` inline strings (≈100 occurrences) → messages.
- Remove dead `components/layout/Header.tsx`, `Footer.tsx`, unused `ai/ChatWidget.tsx` (or fix + wire it; its FAQ now states COD only).
- Fix lint errors in `ProductDetailClient.tsx` (`set-state-in-effect`, `purity`) and `ChatWidget.tsx` (`Date.now`).
- Convert remaining decorative colored utilities (red/green/blue/orange/amber) in checkout/cart/PDP/QuickView to monochrome; keep error/success only.
