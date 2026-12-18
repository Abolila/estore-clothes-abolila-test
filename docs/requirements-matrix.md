# Requirements Traceability

Status: ✅ done · 🟡 partial · ⬜ not started · 🔎 needs DB-backed verification (`pnpm test:store`)

| # | Requirement | Status | Where / note |
|---|---|---|---|
| 1 | Men/women/kids/shoes catalog with specs | 🟡🔎 | catalog + PDP; real photos pending |
| 2 | Guest + registered customers | 🟡🔎 | guest checkout; account flow limited |
| 3 | COD only, no online payment | ✅ | checkout, FAQ/widget corrected |
| 4 | Delivery order created | ✅🔎 | checkout → order → delivery board |
| 5 | Admin: products, images, orders | ✅🔎 | admin pages |
| 6 | Reports | 🟡🔎 | admin Reports page + /api/admin/reports (built, untested) |
| 7 | AI image enhancement | 🟡 | local offline models (AS-36 / PR #35); needs `IMAGE_AI_URL` + `IMAGE_AI_API_KEY` |
| 8 | ar / en / he + RTL | ✅ | 361 keys, parity checked |
| 9 | Cart + invoice | ✅🔎 | |
| 10 | Mobile, fast, secure | 🟡 | 390px overflow fixed; security suite in `test:store` |
| 11 | Monochrome + golden ratio design | 🟡 | home done; checkout/cart/PDP still have decorative colors |
| 12 | Delivery West Bank / Jerusalem / Israel | 🟡 | zones + fees; per-region tax & couriers pending |
| 13 | Brand-first hero, animation, imagery | ✅ | SVG placeholders → real photos next |
| 14 | Social links / posting / ads | 🟡 | footer links from config/env; Media & Social approval + Meta publish (untested); ads/pixels ⬜ |
| 15 | No fake social proof | ✅ | removed random counters/popups |
