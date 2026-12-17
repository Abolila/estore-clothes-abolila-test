# ABOLILA Store

A modern, multilingual e-commerce store built with Next.js 14, featuring a premium black/white/gray design aesthetic.

## Features

### Product Catalog
- **Product Detail Pages** - Full gallery, size/color selectors, related products
- **Category Pages** - Filtered product grids with pagination
- **Search** - Arabic-aware fuzzy search with suggestions
- **Filters** - Price, size, color, availability with URL persistence

### i18n Support
- **Languages**: English, Arabic (العربية), Hebrew (עברית)
- **RTL Support**: Automatic layout direction
- **Localized Content**: Product names, descriptions, UI text

### Marketing Features
- **Product Badges** - New, Sale, Limited Stock
- **Social Proof** - Viewing count, sold count, low stock warnings
- **Countdown Timers** - Deal of the day, flash sales
- **Hero Banners** - Full-width promotional sliders

### AI-Powered Features
- **Smart Search** - Typo tolerance, Arabic dialect handling, voice search
- **Size Advisor** - Questionnaire-based size recommendations
- **Product Recommendations** - Similar products, complete the look
- **Chat Widget** - FAQ bot with WhatsApp handoff

### UX/Design
- Premium black/white/gray color palette
- Smooth animations (Framer Motion)
- Mobile-first responsive design
- Lazy loading with blur placeholders
- Image zoom and lightbox

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Database**: Prisma + SQLite
- **Styling**: Tailwind CSS
- **i18n**: next-intl
- **UI Components**: Headless UI, Heroicons
- **Animations**: Framer Motion, Swiper
- **Search**: Fuse.js (fuzzy search)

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

# Seed sample data
npm run db:seed

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the store.

### Available Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run db:generate` | Generate Prisma client |
| `npm run db:push` | Push schema to database |
| `npm run db:seed` | Seed sample data |
| `npm run db:studio` | Open Prisma Studio |

## Project Structure

```
├── prisma/
│   ├── schema.prisma     # Database schema
│   └── seed.ts           # Sample data seed
├── messages/
│   ├── en.json           # English translations
│   ├── ar.json           # Arabic translations
│   └── he.json           # Hebrew translations
├── src/
│   ├── app/
│   │   ├── [locale]/     # Localized pages
│   │   │   ├── products/[slug]/  # Product detail
│   │   │   ├── category/[slug]/  # Category listing
│   │   │   └── search/   # Search results
│   │   └── api/          # API routes
│   ├── components/       # Reusable components
│   ├── lib/              # Utilities & Prisma
│   └── i18n.ts           # i18n configuration
└── public/               # Static assets
```

## API Endpoints

| Endpoint | Description |
|----------|-------------|
| `GET /api/products` | List products with filters |
| `GET /api/products/[slug]` | Get single product |
| `GET /api/categories` | List all categories |

### Product Filters

```
/api/products?search=shirt&category=men&minPrice=20&maxPrice=100&size=M,L&color=Black&inStock=true&page=1&limit=12&sort=newest
```

## Customization

### Colors
Edit `tailwind.config.ts` to change the color palette:

```ts
colors: {
  primary: { /* grayscale palette */ },
  accent: { /* accent color */ },
}
```

### Adding Products
Use Prisma Studio or add to the seed script:

```bash
npm run db:studio
```

### Adding Languages
1. Create `messages/{locale}.json`
2. Add locale to `src/i18n.ts`
3. Update middleware matcher

## License

Private - ABOLILA Store
