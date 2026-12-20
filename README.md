# AboLila Store

متجر أبوليلى للملابس والأحذية — Palestinian clothing and footwear e-commerce. Arabic: **أبوليلى**. English: **AboLila**. Hebrew: **אבוליילי**.

## Features

- Full e-commerce store with product catalog
- Multi-language support (Arabic, English, Hebrew) with RTL
- Mobile-responsive design
- Shopping cart and checkout (**cash on delivery only**)
- Order tracking by order number and phone
- Admin panel for product, order, and customer management
- Delivery zones (West Bank, Jerusalem, Israel)
- CPU-only optional image AI service (`apps/image-ai`)

## Documentation

- **[Deployment Guide](docs/deployment/DEPLOYMENT.md)** — VPS deployment instructions
- **[Security Checklist](docs/SECURITY.md)** — Security best practices
- **[Bulk Operations](docs/BULK_OPERATIONS.md)** — CSV import/export
- **[Checkout flow](docs/CHECKOUT_FLOW.md)** — Cart and COD checkout
- **[AI models](docs/AI_MODELS.md)** — Local free models (offline rembg + optional ONNX)
- **[Project tracker](docs/project-tracker.md)** — Merge status on `main`

## Tech Stack

- **Framework**: Next.js with App Router
- **Language**: TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **Styling**: Tailwind CSS with RTL support
- **i18n**: next-intl
- **Authentication**: JWT with bcrypt
- **Production**: PM2 + Nginx (see deployment docs)

## Getting Started

### Prerequisites

- Node.js 20 LTS
- pnpm (recommended)
- PostgreSQL 14+ (Docker Compose included)

### Development

```bash
git clone https://github.com/Abolila/estore-clothes-abolila-test.git
cd estore-clothes-abolila-test
pnpm install
cp .env.example .env.local   # or cp .env.production.example .env for deploy templates
docker compose up -d            # optional: local PostgreSQL + Adminer (+ image-ai)
pnpm prisma generate
pnpm prisma db push
pnpm image-ai:models            # download local u2net + CLIP (~250MB, setup only)
pnpm visual-search:seed         # embed catalog photos for search-by-image
pnpm dev
```

- Store: [http://localhost:3000/ar](http://localhost:3000/ar)
- Admin: [http://localhost:3000/ar/admin](http://localhost:3000/ar/admin)
- Adminer: [http://localhost:8080](http://localhost:8080) (when using Docker Compose)
- Image AI: [http://localhost:8000/health](http://localhost:8000/health) (`docker compose up -d --build image-ai`)

### Production

See [docs/deployment/DEPLOYMENT.md](docs/deployment/DEPLOYMENT.md). Quick path:

```bash
pnpm build
pm2 start ecosystem.config.js --env production
```

Staff can add and edit products but cannot access reports, settings, staff management, or orders.

## Project Structure

```
docs/                    # Deployment, security, checkout, AI models
apps/image-ai/           # FastAPI image processing (optional)
src/app/                 # Store, admin, API routes
src/components/          # UI, store, admin
src/lib/                 # Prisma, auth, cart, checkout helpers
src/messages/            # ar.json, en.json, he.json
prisma/                  # Schema, seeds, backup scripts
scripts/                 # update, SSL, healthcheck
```

## Available Scripts

```bash
pnpm dev                 # Development server
pnpm build               # Production build
pnpm start               # Production server
pnpm lint                # ESLint
pnpm prisma studio       # Database GUI
pnpm image-ai:models     # Download/refresh local free ONNX weights
pnpm visual-search:seed  # Seed CLIP embeddings for catalog photos
pnpm image-ai:models:list
pnpm image-ai:smoke      # Offline rembg smoke test
```

## License

Private — all rights reserved.