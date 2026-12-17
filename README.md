# ABOLILA STORE

A multilingual e-commerce platform for clothing retail with Arabic, English, and Hebrew support.

## Documentation

- **[Deployment Guide](docs/deployment/DEPLOYMENT.md)** - Complete VPS deployment instructions
- **[Security Checklist](docs/SECURITY.md)** - Security best practices and checklist
- **[Bulk Operations](docs/BULK_OPERATIONS.md)** - CSV import/export and bulk operations

## Quick Start

### Prerequisites

- Node.js 20 LTS
- PostgreSQL 14+
- pnpm

### Development

```bash
# Install dependencies
pnpm install

# Set up environment
cp .env.production.example .env
# Edit .env with your database credentials

# Run database migrations
npx prisma migrate dev

# Seed database with sample data
npx ts-node prisma/scripts/seed.ts

# Start development server
pnpm dev
```

### Production Deployment

See the [Deployment Guide](docs/deployment/DEPLOYMENT.md) for complete instructions.

Quick deployment:

```bash
# Build application
pnpm build

# Start with PM2
pm2 start ecosystem.config.js --env production
```

## Project Structure

```
├── docs/
│   ├── deployment/
│   │   └── DEPLOYMENT.md      # Main deployment guide
│   ├── BULK_OPERATIONS.md     # Bulk import/export guide
│   └── SECURITY.md            # Security checklist
├── prisma/
│   └── scripts/
│       ├── seed.ts            # Database seed script
│       ├── backup.sh          # Database backup script
│       └── restore.sh         # Database restore script
├── scripts/
│   ├── update.sh              # Application update script
│   ├── ssl-renew.sh           # SSL renewal script
│   └── healthcheck.sh         # Health monitoring script
├── nginx.conf                  # Nginx configuration
├── ecosystem.config.js         # PM2 configuration
└── .env.production.example     # Environment template
```

## Configuration Files

| File | Description |
|------|-------------|
| `ecosystem.config.js` | PM2 process manager configuration |
| `nginx.conf` | Nginx reverse proxy configuration |
| `.env.production.example` | Environment variables template |

## Scripts

| Script | Description |
|--------|-------------|
| `prisma/scripts/seed.ts` | Seed database with initial data |
| `prisma/scripts/backup.sh` | Create database backup |
| `prisma/scripts/restore.sh` | Restore from backup |
| `scripts/update.sh` | Update application from git |
| `scripts/ssl-renew.sh` | Renew SSL certificates |
| `scripts/healthcheck.sh` | Monitor application health |

## Features

- 🌐 Multilingual (Arabic, English, Hebrew)
- 🛒 Full e-commerce functionality
- 👤 Customer accounts
- 📦 Order management
- 🚚 Delivery zones
- 📊 Admin dashboard
- 📱 Mobile responsive
- 🔒 Secure authentication

## Tech Stack

- **Framework**: Next.js
- **Database**: PostgreSQL with Prisma ORM
- **Process Manager**: PM2
- **Web Server**: Nginx
- **SSL**: Let's Encrypt

## License

Proprietary - All rights reserved.
