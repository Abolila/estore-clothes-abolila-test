# أبوليلى Store - Admin Panel

A modern, multilingual e-commerce admin panel built with Next.js 14, featuring comprehensive product management, order processing, and reporting capabilities.

## Features

### Core Features
- **Multilingual Support** - Arabic, English, and Hebrew with RTL support
- **Product Management** - Full CRUD with variants, images, and categories
- **Order Management** - Complete workflow from new to delivered
- **Inventory Tracking** - Stock levels, low stock alerts, adjustment logs
- **Delivery Slip Printing** - A5 paper and 80mm thermal formats with QR codes
- **Reports Dashboard** - Sales overview, charts, and CSV exports

### Admin Features
- Role-based access: Super Admin, Admin, Manager, Staff, Warehouse, Support, Developer
- Permissions matrix at `/admin/settings/permissions`
- Local AI model registry (works when image service is offline)
- Product image variations (clean background, enhanced, studio, lifestyle, high contrast)
- Global search across products, orders, customers
- Bulk operations (delete, status change, price updates)
- CSV import/export for products
- Audit logging for all actions

### Technical Features
- **Security**: Zod validation, bcrypt hashing, CSRF protection
- **Performance**: Image optimization with Sharp, lazy loading, pagination
- **Database**: Prisma ORM with SQLite (easily switchable to PostgreSQL)

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Database**: SQLite with Prisma ORM
- **Styling**: Tailwind CSS
- **i18n**: next-intl
- **Validation**: Zod
- **Image Processing**: Sharp
- **Charts**: Recharts
- **Icons**: Lucide React

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Generate Prisma client
npm run db:generate

# Push database schema
npm run db:push

# Seed the database with sample data
npm run db:seed

# Start development server
npm run dev
```

### Default Credentials

After running the seed script ( **change these before production** ):

- **Super Admin**: admin@abolila.com / admin123
- **Staff**: staff@abolila.com / staff123

Staff can add and edit products but cannot access reports, settings, staff management, or orders.

## Project Structure

```
src/
├── app/
│   ├── [locale]/           # Locale-based routing
│   │   ├── admin/          # Admin panel pages
│   │   │   ├── products/   # Product management
│   │   │   ├── orders/     # Order management
│   │   │   ├── inventory/  # Stock management
│   │   │   ├── reports/    # Reports & analytics
│   │   │   └── settings/   # Store settings
│   │   └── layout.tsx      # Root layout with i18n
│   └── api/                # API routes
│       ├── auth/           # Authentication endpoints
│       ├── products/       # Product CRUD API
│       └── orders/         # Order management API
├── components/
│   └── admin/              # Admin components
│       ├── ui/             # Reusable UI components
│       └── layout/         # Layout components
├── lib/
│   ├── auth.ts             # Authentication utilities
│   ├── db.ts               # Prisma client
│   ├── utils.ts            # Helper functions
│   ├── validations.ts      # Zod schemas
│   ├── images.ts           # Image processing
│   ├── csv.ts              # CSV import/export
│   └── hooks/              # Custom React hooks
├── messages/               # Translation files
│   ├── en.json
│   ├── ar.json
│   └── he.json
└── i18n.ts                 # i18n configuration

prisma/
├── schema.prisma           # Database schema
├── dev.db                  # SQLite database
└── scripts/
    ├── seed.ts             # Database seeding
    ├── backup.sh           # Backup script
    └── restore.sh          # Restore script
```

## API Documentation

### Authentication

#### POST /api/auth/login
Login to admin panel.

```json
{
  "email": "admin@abolila.com",
  "password": "admin123"
}
```

#### POST /api/auth/logout
Logout and invalidate session.

### Products

#### GET /api/products
List products with filters.

Query params:
- `status`: ACTIVE | DRAFT | ARCHIVED
- `category`: Category ID
- `search`: Search term
- `page`: Page number
- `limit`: Items per page

#### POST /api/products
Create a new product.

#### PATCH /api/products/[id]
Update a product.

#### DELETE /api/products/[id]
Delete a product.

#### POST /api/products/[id]/duplicate
Duplicate a product.

### Orders

#### GET /api/orders
List orders with filters.

#### GET /api/orders/[id]
Get order details.

#### PATCH /api/orders/[id]/status
Update order status.

## Database Scripts

```bash
npm run db:generate   # Generate Prisma client
npm run db:push       # Push schema changes
npm run db:seed       # Seed database
npm run db:studio     # Open Prisma Studio
npm run db:backup     # Backup database
npm run db:restore    # Restore database
```

## Environment Variables

```env
DATABASE_URL="file:./dev.db"
AUTH_SECRET="your-secret-key"
NEXTAUTH_URL="http://localhost:3000"
```

## Order Workflow

```
NEW → CONFIRMED → PREPARING → OUT_FOR_DELIVERY → DELIVERED
       ↓            ↓              ↓
   CANCELLED    CANCELLED     CANCELLED/RETURNED
```

## Security

- Input validation with Zod
- SQL injection prevention via Prisma
- Password hashing with bcrypt (12 rounds)
- HTTP-only session cookies
- Role-based access control
- Audit logging

---

Built with ❤️ for ABOLILA Store
