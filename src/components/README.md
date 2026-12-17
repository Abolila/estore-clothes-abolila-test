# Components

Reusable React components for the ABOLILA Store.

## Directory Structure

```
components/
├── ai/                    # AI-powered features
│   ├── ChatWidget.tsx     # FAQ chatbot with WhatsApp handoff
│   ├── ProductRecommendations.tsx  # Related products & recently viewed
│   ├── SizeAdvisor.tsx    # Size recommendation questionnaire
│   └── SmartSearch.tsx    # Fuzzy search with Arabic support
│
├── category/              # Category-related components
│   └── CategoryCard.tsx   # Category card with image overlay
│
├── filters/               # Product filtering
│   └── FilterSidebar.tsx  # Filter drawer with URL persistence
│
├── layout/                # Layout components
│   ├── Header.tsx         # Site header with nav & search
│   ├── Footer.tsx         # Site footer
│   └── LocaleSwitcher.tsx # Language selector dropdown
│
├── product/               # Product-related components
│   ├── ProductCard.tsx    # Product card with quick add
│   ├── ImageGallery.tsx   # Product image gallery with lightbox
│   ├── SizeSelector.tsx   # Size selection buttons
│   ├── ColorSelector.tsx  # Color dots with selection
│   ├── QuantitySelector.tsx  # Quantity +/- input
│   ├── ProductBadges.tsx  # New/Sale/Limited badges
│   ├── SocialProof.tsx    # Viewing count, low stock warnings
│   ├── SizeChartModal.tsx # Size chart modal with tabs
│   └── ShareProduct.tsx   # WhatsApp/copy link share
│
├── promotional/           # Marketing components
│   ├── HeroBanner.tsx     # Hero slider with CTAs
│   └── CountdownTimer.tsx # Deal countdown timer
│
└── search/                # Search functionality
    └── SearchModal.tsx    # Global search modal
```

## Component Standards

### TypeScript
- All components use TypeScript with strict types
- Props interfaces are documented with JSDoc
- Export both component and types

### Styling
- Tailwind CSS for styling
- `cn()` utility for conditional classes
- Animations via Tailwind and Framer Motion

### i18n
- Use `useTranslations()` hook from next-intl
- Support RTL layouts (Arabic, Hebrew)

### Accessibility
- Semantic HTML elements
- ARIA labels where needed
- Keyboard navigation support

## Example Usage

```tsx
import ProductCard from '@/components/product/ProductCard';

<ProductCard
  product={product}
  locale="en"
  animationDelay={100}
/>
```

## Adding New Components

1. Create component in appropriate folder
2. Add JSDoc documentation
3. Export from folder index if creating multiple related components
4. Add to this README
