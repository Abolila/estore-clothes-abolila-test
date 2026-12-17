# ABOLILA STORE

متجر أبوليلا للملابس والأحذية - Palestinian clothing and footwear e-commerce store.

## Features

- 🛍️ Full e-commerce store with product catalog
- 🌍 Multi-language support (Arabic, English, Hebrew) with RTL
- 📱 Mobile-responsive design
- 👔 Categories: Men, Women, Kids, Shoes, Accessories
- 🛒 Shopping cart and checkout (Cash on Delivery)
- 📦 Order tracking by order number and phone
- 👨‍💼 Admin panel for product, order, and customer management
- 🚚 Multiple delivery zones (West Bank, Jerusalem, Israel)

## Tech Stack

- **Framework**: Next.js 14+ with App Router
- **Language**: TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **Styling**: Tailwind CSS with RTL support
- **i18n**: next-intl
- **Authentication**: JWT with bcrypt
- **UI**: Custom components with Lucide icons

## Getting Started

### Prerequisites

- Node.js 18+ 
- pnpm (recommended) or npm
- Docker (for PostgreSQL) or a PostgreSQL installation

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/Abolila/estore-clothes-abolila-test.git
   cd estore-clothes-abolila-test
   ```

2. **Install dependencies**
   ```bash
   pnpm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env.local
   ```
   Edit `.env.local` with your database credentials.

4. **Start the database**
   ```bash
   docker compose up -d
   ```
   Or use your existing PostgreSQL installation.

5. **Run database migrations**
   ```bash
   pnpm prisma generate
   pnpm prisma db push
   ```

6. **Start the development server**
   ```bash
   pnpm dev
   ```

7. **Open the app**
   - Store: [http://localhost:3000/ar](http://localhost:3000/ar)
   - Admin: [http://localhost:3000/ar/admin](http://localhost:3000/ar/admin)

### Database Management

- **View database with Adminer**: [http://localhost:8080](http://localhost:8080)
  - System: PostgreSQL
  - Server: db
  - Username: postgres
  - Password: password
  - Database: abolila_store

- **Prisma Studio** (GUI for database):
  ```bash
  pnpm prisma studio
  ```

## Project Structure

```
src/
├── app/
│   ├── [locale]/
│   │   ├── (store)/          # Customer-facing pages
│   │   │   ├── page.tsx      # Home
│   │   │   ├── products/     # Product catalog
│   │   │   ├── cart/         # Shopping cart
│   │   │   ├── checkout/     # Checkout flow
│   │   │   └── order-tracking/
│   │   └── admin/            # Admin panel
│   │       ├── page.tsx      # Dashboard
│   │       ├── products/
│   │       ├── orders/
│   │       ├── customers/
│   │       └── settings/
│   └── api/                  # API routes
│       ├── products/
│       ├── orders/
│       └── auth/
├── components/
│   ├── ui/                   # Reusable UI components
│   ├── store/                # Store-specific components
│   └── admin/                # Admin-specific components
├── lib/
│   ├── prisma.ts            # Prisma client
│   ├── auth.ts              # Authentication utilities
│   ├── i18n.ts              # i18n configuration
│   └── utils.ts             # Utility functions
├── messages/                 # Translation files
│   ├── ar.json              # Arabic
│   ├── en.json              # English
│   └── he.json              # Hebrew
└── prisma/
    └── schema.prisma        # Database schema
```

## Available Scripts

```bash
pnpm dev          # Start development server
pnpm build        # Build for production
pnpm start        # Start production server
pnpm lint         # Run ESLint
pnpm prisma generate  # Generate Prisma client
pnpm prisma db push   # Push schema to database
pnpm prisma studio    # Open Prisma Studio
```

## Design System

- **Colors**: Black, white, gray (monochrome)
- **Spacing**: Fibonacci-based (8, 13, 21, 34, 55px)
- **Font Sizes**: Golden ratio (16, 21, 26, 34, 55px)
- **Font**: IBM Plex Sans Arabic
- **Touch Targets**: Minimum 44px
- **Transitions**: 250ms ease-in-out

## Deployment

### Production Build

```bash
pnpm build
pnpm start
```

### Docker Deployment

```bash
# Build the image
docker build -t abolila-store .

# Run with docker compose
docker compose -f docker-compose.prod.yml up -d
```

### Environment Variables for Production

```env
DATABASE_URL="postgresql://user:password@host:5432/abolila_store"
JWT_SECRET="your-secure-production-secret"
NEXT_PUBLIC_APP_URL="https://your-domain.com"
NODE_ENV="production"
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

Private - All rights reserved.

---

Built with ❤️ for ABOLILA STORE
