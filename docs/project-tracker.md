# AboLila — status

Updated: 17 Dec 2026. Arabic brand: أبوليلى (one word). English: AboLila. Hebrew: אבוליילי. Locales: ar, en, he. Checkout is cash on delivery only.

Live board is the Project tracker. This file is the same picture for GitHub.

## Done

- Project foundation on `main` (Next.js, Prisma, Arabic/English/Hebrew, store and admin shells)
- Screen guide: customer and admin screens, including what is not built yet
- Image processing service (merged https://github.com/Abolila/estore-clothes-abolila-test/pull/1)
- Optional local ONNX models and `/api/models` (merged https://github.com/Abolila/estore-clothes-abolila-test/pull/6)
- Cart and guest checkout (merged https://github.com/Abolila/estore-clothes-abolila-test/pull/2)
- Deployment and security guide (merged https://github.com/Abolila/estore-clothes-abolila-test/pull/3)

## Ready for review

Merge each follow-up after the pull request it stacks on.
- Product catalog: https://github.com/Abolila/estore-clothes-abolila-test/pull/4
- Outfit builder, attributes, and zoom, after the catalog: https://github.com/Abolila/estore-clothes-abolila-test/pull/9
- Admin panel: https://github.com/Abolila/estore-clothes-abolila-test/pull/5
- Staff roles, model screen, and image variations, after the admin panel: https://github.com/Abolila/estore-clothes-abolila-test/pull/7
- This status file: https://github.com/Abolila/estore-clothes-abolila-test/pull/8
- Delivery companies, batch printing, and cash settlements, after the staff-roles pull request: https://github.com/Abolila/estore-clothes-abolila-test/pull/10
- Editorial homepage, filters, quick view, wishlist, size guide, return policy, WhatsApp abandoned-cart note, and SEO titles, after the outfit builder. English name on this branch is AboLila: https://github.com/Abolila/estore-clothes-abolila-test/pull/11
- Run AboLila store free in the browser (Codespaces & Gitpod): https://github.com/Abolila/estore-clothes-abolila-test/pull/13

## Not in scope

- Visa or any online payment
- Paid APIs and online model calls
- Courier API integrations

## Still needs your numbers

- Delivery fees by city and zone
- Tax, if any
- Delivery company names
- Logo and real product photos
- Change the seed admin passwords before production