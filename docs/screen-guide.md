# Screen Guide

Store layout (`src/app/[locale]/(store)/layout.tsx`) gives every page the header + footer. Pages outside the `(store)` group do **not** get them — always add storefront pages inside `(store)`.

| Route | Purpose | Notes |
|---|---|---|
| `/[locale]` | Home: hero, marquee, 4 categories, why-us | strings from `home.*`, `footer.*` |
| `/products`, `/category/[slug]`, `/search` | Catalog, category, search | need DB |
| `/products/[slug]` | Product detail | real low-stock hint only |
| `/cart` → `/checkout` → `/order-confirmation` | COD checkout, guest allowed | zone fees, coupons |
| `/order-tracking` | Track by order number + phone | |
| `/wishlist`, `/returns`, `/outfit-builder` | Extras | moved into `(store)`. Outfit builder can show an optional three-panel catalog preview; person-clip animation stays off |
| `/contact`, `/shipping`, `/privacy`, `/terms` | Info pages | |
| `/admin/login` → `/admin/(protected)/*` | Admin: products, orders, delivery, preparation, settlements, translations, permissions, marketing, AI, settings | customers/inventory/reports pending |
